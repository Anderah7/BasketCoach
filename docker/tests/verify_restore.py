"""Verify only fictitious smoke backups/demos on isolated Compose publications."""
import argparse
import json
from pathlib import Path
import subprocess
from urllib.parse import urlparse

import httpx
from smoke import ROOT, PNG, MP4


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--url',required=True)
    parser.add_argument('--env-file',required=True)
    parser.add_argument('--project',required=True)
    parser.add_argument('--demo-package')
    parser.add_argument('--create-sentinel',action='store_true')
    parser.add_argument('--check-sentinel',action='store_true')
    args = parser.parse_args()
    if not args.project.startswith('basketcoach-docker-test'):
        raise RuntimeError('Only isolated Docker smoke projects are permitted')
    compose = ['docker','compose','--project-directory',str(ROOT),'-f',str(ROOT/'compose.yaml'),
               '--env-file',str(Path(args.env_file).resolve()),'-p',args.project]
    url = urlparse(args.url)
    if url.hostname not in ('127.0.0.1','localhost') or subprocess.check_output(compose+['port','frontend','8080'],text=True).strip() != f'127.0.0.1:{url.port}':
        raise RuntimeError('URL does not match this isolated Compose frontend')
    seed = json.loads((ROOT/'docker/.tmp/smoke.json').read_text())
    accounts = seed['accounts']
    if args.demo_package:
        accounts = {}
        text = (Path(args.demo_package)/'DEMO_ACCOUNTS.md').read_text()
        for line in text.splitlines():
            fields = [p.strip() for p in line.strip('|').split('|')]
            if fields and fields[0] in ('ADMIN','COACH','PLAYER','FAN'):
                role,email,username,password = fields
                accounts[role.lower()] = {'email':email,'password':password,'id':int(username.removeprefix('demo_'))}
    with httpx.Client(base_url=args.url+'/api/',timeout=20) as client:
        for role, account in accounts.items():
            result = client.post('sports/users/login',json={'email':account['email'],'password':account['password']})
            assert result.status_code == 200, (role,result.status_code,result.text[:150])
            account['token'] = result.json()['access_token']
            own = client.get('sports/users/me',headers={'Authorization':'Bearer '+account['token']})
            assert own.status_code == 200 and own.json()['role'] == role
            assert own.json()['id'] == account['id']
            if args.demo_package: assert own.json()['name'].startswith('Demo ')
        player,coach = accounts['player'],accounts['coach']
        p = {'Authorization':'Bearer '+player['token']}; c = {'Authorization':'Bearer '+coach['token']}
        stats = client.get('sports/players/me/stats',headers=p)
        assert stats.status_code == 200 and stats.json()['totals']['points'] == 20
        assert stats.json()['history'][0]['team']['id'] == seed['team_id']
        assert client.get(f"sports/media/{seed['avatar_id']}",headers=p).content == PNG
        history = client.get(f"communication/conversations/{seed['conversation_id']}/messages",headers=p)
        assert history.status_code == 200 and len(history.json()['items']) == 3
        if args.demo_package: assert history.json()['items'][0]['text'] == 'Demo message'
        assert client.get(f"communication/messages/{seed['image_id']}/media",headers=p).content == PNG
        video = client.get(f"communication/messages/{seed['video_id']}/media",headers={**p,'Range':'bytes=0-15'})
        assert video.status_code == 206 and video.content == MP4[:16]
        assert client.get('communication/notifications/unread-count',headers=p).json()['unread_count'] >= 1
        sentinel_file = ROOT/'docker/.tmp/restore-sentinel.json'
        if args.create_sentinel:
            result = client.post('sports/exercises',headers=c,json={'name':'Post-restore edit retained','description':'Synthetic persistence check','category':'Shooting'})
            assert result.status_code == 201, (result.status_code,result.text[:250])
            sentinel_file.write_text(json.dumps({'id':result.json()['id']}))
        if args.check_sentinel:
            identifier = json.loads(sentinel_file.read_text())['id']
            result = client.get('sports/exercises',headers=c)
            assert result.status_code == 200 and any(row['id'] == identifier and row['name'] == 'Post-restore edit retained' for row in result.json())
    print('PASS: restored roles/logins, historical sports IDs, statistics, conversations, notifications, photos and Range media are intact.')


if __name__ == '__main__': main()
