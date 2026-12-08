"""Opt-in integration smoke against this task's isolated Docker project only.

Run after starting compose with docker/.tmp/test.env. Never targets Windows DBs.
"""
import argparse
import base64
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import secrets
import subprocess
import time
from urllib.parse import urlparse
from uuid import uuid4

import httpx
from websockets.sync.client import connect

ROOT = Path(__file__).resolve().parents[2]
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0c0AAAAASUVORK5CYII=')
# A synthetic ISO-BMFF header: verifies upload/Range transport, not video decoding.
MP4 = bytes.fromhex('000000206674797069736f6d0000020069736f6d69736f32617663316d703431') + b'\x00' * 64


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--env-file', required=True)
    parser.add_argument('--project', required=True)
    parser.add_argument('--url', required=True)
    args = parser.parse_args()
    if not args.project.startswith('basketcoach-docker-test'):
        raise RuntimeError('Smoke writes are restricted to basketcoach-docker-test* projects')
    url = urlparse(args.url)
    if url.hostname not in ('127.0.0.1','localhost') or url.port is None:
        raise RuntimeError('Use the isolated frontend localhost URL')
    compose = ['docker','compose','--project-directory',str(ROOT),'-f',str(ROOT/'compose.yaml'),
               '--env-file',str(Path(args.env_file).resolve()),'-p',args.project]
    ports = subprocess.check_output(compose + ['port','frontend','8080'], text=True).strip()
    if ports != f'127.0.0.1:{url.port}':
        raise RuntimeError('HTTP URL does not match the isolated Docker frontend publication')
    client = httpx.Client(base_url=args.url.rstrip('/'), timeout=30)
    def request(method, path, *, who=None, expected=200, **kwargs):
        headers = dict(kwargs.pop('headers', {}))
        if who: headers['Authorization'] = 'Bearer ' + who['token']
        result = client.request(method, '/api/' + path, headers=headers, **kwargs)
        if result.status_code != expected:
            raise AssertionError(f'{method} {path}: expected {expected}, got {result.status_code}: {result.text[:250]}')
        return result.json() if result.content and 'application/json' in result.headers.get('content-type','') else result
    def wait(check, description):
        for _ in range(30):
            if check(): return
            time.sleep(.5)
        raise AssertionError(description)
    assert client.get('/').status_code == 200
    docs = client.get('/api/sports/docs')
    assert docs.status_code == 200 and '/api/sports/openapi.json' in docs.text
    request('GET','sports/openapi.json')
    request('GET','communication/health')
    request('GET','sports/users/me',expected=401)
    request('POST','ai/generate',expected=404,json={})
    request('POST','communication/internal/notifications',expected=404,json={})
    accounts = {}
    prefix = uuid4().hex[:8]
    for role in ('coach','player','fan','admin'):
        password = secrets.token_urlsafe(15)
        email = f'{prefix}_{role}@example.com'
        user = request('POST','sports/users/register',expected=201,json={
            'name': f'Docker {role}', 'username':f'test_{prefix}_{role}', 'email':email,
            'password':password,'role':'fan' if role == 'admin' else role,
        })
        if role == 'admin':
            subprocess.run(compose + ['exec','-T','sportsService','python','promote_admin.py','--user-id',str(user['id'])],check=True,capture_output=True)
        token = request('POST','sports/users/login',json={'email':email,'password':password})['access_token']
        accounts[role] = {**user,'token':token,'email':email,'password':password}
        assert request('GET','sports/users/me',who=accounts[role])['role'] == role
    coach, player, fan, admin = [accounts[r] for r in ('coach','player','fan','admin')]
    request('GET','sports/competitions',who=fan)
    request('POST','sports/competitions',who=player,expected=403,json={'name':'Forbidden'})
    team = request('POST','sports/teams',who=coach,expected=201,json={'name':'Docker Team '+prefix,'category':'Demo'})
    away = request('POST','sports/teams',who=coach,expected=201,json={'name':'Docker Away '+prefix,'category':'Demo'})
    request('POST','sports/players/me/team',who=player,json={'invitation_code':team['invitation_code']})
    exercise = request('POST','sports/exercises',who=coach,expected=201,json={'name':'Docker drill','description':'Synthetic demonstration drill','category':'Shooting','difficulty':'Easy','equipment':'Ball'})
    request('POST',f"sports/exercises/{exercise['id']}/media",who=coach,expected=201,files={'files':('fixture.png',PNG,'image/png')})
    avatar = request('PUT','sports/users/me/avatar',who=player,files={'file':('fixture.png',PNG,'image/png')})
    assert request('GET',f"sports/media/{avatar['id']}",who=player).content == PNG
    future = (datetime.now(timezone.utc)+timedelta(days=10)).isoformat()
    training = request('POST','sports/trainings',who=coach,expected=201,json={'team_id':team['id'],'title':'Docker session','description':'Synthetic session','date':future,'duration':30,'exercises':[{'exercise_id':exercise['id'],'duration':30,'sets':3,'repetitions':10}]})
    assigned = request('POST',f"sports/trainings/{training['id']}/assignments",who=coach,expected=201,json={'player_ids':[player['id']]})[0]
    link = training['exercises'][0]['id']
    request('PATCH',f"sports/players/me/trainings/{assigned['id']}/exercises/{link}",who=player,json={'completed':True})
    competition = request('POST','sports/competitions',who=admin,expected=201,json={'name':'Docker league '+prefix})
    season = request('POST','sports/seasons',who=admin,expected=201,json={'competition_id':competition['id'],'name':'Docker season','start_date':future[:4]+'-01-01','end_date':future[:4]+'-12-31'})
    request('POST',f"sports/seasons/{season['id']}/teams",who=admin,expected=201,json={'team_ids':[team['id'],away['id']]})
    fixture = request('POST','sports/matches',who=admin,expected=201,json={'home_team_id':team['id'],'away_team_id':away['id'],'match_date':future,'location':'Synthetic court','season_id':season['id'],'match_type':'OFFICIAL'})
    request('GET','sports/players/me/matches',who=player)
    request('PUT',f"sports/players/me/matches/{fixture['id']}/availability",who=player,json={'status':'AVAILABLE','comment':'Demo attendance'})
    # Populate four more fictitious profiles to exercise five distinct starters.
    ids = [player['id']]
    for i in range(4):
        email = f'{prefix}_reserve{i}@example.com'; password = secrets.token_urlsafe(15)
        reserve = request('POST','sports/users/register',expected=201,json={'name':f'Reserve {i}','username':f'reserve_{prefix}_{i}','email':email,'password':password,'role':'player'})
        token = request('POST','sports/users/login',json={'email':email,'password':password})['access_token']
        request('POST','sports/players/me/team',who={'token':token},json={'invitation_code':team['invitation_code']})
        ids.append(reserve['id'])
    slots = [{'player_id':p,'court_position':s} for p,s in zip(ids,('PG','SG','SF','PF','C'))]
    lineup = request('POST',f"sports/teams/{team['id']}/lineups",who=coach,expected=201,json={'name':'Docker five','players':slots})
    request('PUT',f"sports/matches/{fixture['id']}/teams/{team['id']}/lineup",who=coach,json={'lineup_id':lineup['id']})
    request('PATCH',f"sports/matches/{fixture['id']}/result",who=admin,json={'home_score':80,'away_score':70})
    request('PUT',f"sports/matches/{fixture['id']}/players/{player['id']}/stats",who=coach,json={'team_id':team['id'],'points':20,'rebounds':8,'assists':4,'steals':2,'blocks':1,'turnovers':3,'fouls':2,'minutes':30})
    assert request('GET','sports/players/me/stats',who=player)['totals']['points'] == 20
    assert request('GET',f"sports/seasons/{season['id']}/standings",who=fan)['items'][0]['wins'] == 1
    unavailable = request('POST','sports/ai/generate',who=coach,expected=503,json={'team_id':team['id'],'prompt':'Synthetic drill','generation_type':'EXERCISES','exercise_mode':'NEW'})
    assert 'GEMINI_API_KEY' in unavailable['detail']
    friendship = request('POST','sports/friends/requests',who=player,expected=201,json={'user_id':coach['id']})
    request('POST',f"sports/friends/requests/{friendship['id']}/accept",who=coach)
    wait(lambda: request('GET','communication/notifications/unread-count',who=coach)['unread_count'] >= 1,'Friend notifications were not delivered')
    conversation = request('POST','communication/conversations',who=coach,expected=201,json={'user_id':player['id']})
    sockets = []
    try:
        for account in (coach,player):
            ticket = request('POST','communication/ws/tickets',who=account)['ticket']
            socket = connect(args.url.replace('http','ws',1)+'/api/communication/ws', origin=args.url, open_timeout=10)
            socket.send(json.dumps({'event':'authenticate','ticket':ticket}))
            assert json.loads(socket.recv(timeout=10))['event'] == 'ready'
            sockets.append(socket)
        client_id = str(uuid4())
        sockets[0].send(json.dumps({'event':'message.send','conversation_id':conversation['id'],'client_message_id':client_id,'type':'TEXT','text':'Synthetic Docker message'}))
        def receive_event(socket, event):
            for _ in range(10):
                frame = json.loads(socket.recv(timeout=10))
                if frame['event'] == event: return frame
            raise AssertionError('Expected WebSocket event '+event)
        receive_event(sockets[0],'message.ack')
        receive_event(sockets[1],'message.received')
        image = request('POST',f"communication/conversations/{conversation['id']}/messages/media",who=coach,expected=201,
            data={'client_message_id':str(uuid4()),'text':'Synthetic image'},files={'file':('fixture.png',PNG,'image/png')})['message']
        assert request('GET',f"communication/messages/{image['id']}/media",who=player).content == PNG
        video = request('POST',f"communication/conversations/{conversation['id']}/messages/media",who=coach,expected=201,
            data={'client_message_id':str(uuid4()),'text':'Synthetic video transport'},files={'file':('fixture.mp4',MP4,'video/mp4')})['message']
        ranged = request('GET',f"communication/messages/{video['id']}/media",who=player,expected=206,headers={'Range':'bytes=0-15'})
        assert ranged.content == MP4[:16]
        request('GET',f"communication/messages/{image['id']}/media",who=fan,expected=403)
        wait(lambda: request('GET','communication/notifications/unread-count',who=player)['unread_count'] >= 1,'Chat notifications missing')
        assert len(request('GET',f"communication/conversations/{conversation['id']}/messages",who=player)['items']) == 3
    finally:
        for socket in sockets: socket.close()
    # Only fictitious test identities; used for persistence/restore checks.
    output = ROOT/'docker/.tmp/smoke.json'
    output.write_text(json.dumps({'accounts':accounts,'team_id':team['id'],'match_id':fixture['id'],'conversation_id':conversation['id'],'avatar_id':avatar['id'],'image_id':image['id'],'video_id':video['id']},indent=2),encoding='utf-8')
    client.close()
    print('PASS: Nginx, Swagger, JWT/roles, sports, standings, lineups, stats, friendship notifications, WebSockets, multipart and Range transport. Gemini was not called.')


if __name__ == '__main__': main()
