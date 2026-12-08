const API_BASE = '/api/sports'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export interface ApiRequestOptions {
  service?: 'sports' | 'communication'
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  token?: string
  signal?: AbortSignal
}

function fallbackError(status: number): string {
  if (status === 400) return 'Invalid request. Check the information you entered.'
  if (status === 401) return 'Your session has expired. Log in again.'
  if (status === 403) return 'You do not have permission to do this.'
  if (status === 404) return 'The requested item was not found.'
  if (status === 409) return 'This action conflicts with existing data.'
  if (status === 413) return 'The selected file is too large.'
  if (status === 422) return 'Check the form fields and try again.'
  if (status === 503) return 'The service is unavailable or not configured.'
  if (status === 504) return 'The service took too long to respond.'
  return 'The request could not be completed. Please try again.'
}

function englishDetail(detail: string, status: number): string {
  if ([
    'Competition and season filters only include official matches',
    'Season does not belong to the selected competition', 'Individual statistics are private',
    'You can only read your own statistics', "You cannot read this player's statistics",
    'Only players can read their personal statistics', 'The team filter must match the requested team',
    'Only team coaches and administrators can view match statistics',
    'Statistics can only be saved for finished matches',
    'The recorded team cannot be changed; legacy records need verified affiliation',
    'Initial statistics require a current member of this team', 'Statistics changed concurrently; refresh and retry',
  ].includes(detail)) return detail
  const translations: Record<string, string> = {
    'Email o contraseña incorrectos': 'Incorrect email or password.',
    'Usuario desactivado': 'Your account is inactive.',
    'El jugador ya pertenece a un equipo': 'You already belong to a team.',
    'Código de invitación inválido': 'Invalid invitation code.',
    'El jugador no pertenece a ningún equipo': 'You do not currently belong to a team.',
    'La asignación está cancelada': 'This assignment is cancelled and its progress cannot be changed.',
    'La asignación pertenece a un equipo anterior': 'This assignment belongs to a previous team.',
    'El entrenamiento ya tiene asignaciones': 'This training session already has assignments.',
    'El entrenamiento ya tiene progreso registrado': 'This training session already has recorded progress.',
    'Solo se pueden modificar entrenamientos manuales': 'Only manual training sessions can be edited or deleted.',
    'El dorsal ya está asignado en este equipo': 'That jersey number is already taken on this team.',
    'El dorsal ya está asignado a otro jugador': 'That jersey number is already assigned to another player.',
    'No eres el entrenador de este equipo': 'You are not the coach of this team.',
    'El jugador no pertenece a este equipo': 'This player does not belong to this team.',
    'No hay ejercicios del catálogo disponibles para este entrenador': 'No catalogue exercises are available for this coach.',
    'El servicio IA tardó demasiado': 'The AI service took too long to respond.',
    'No se pudo contactar con el servicio IA': 'Could not contact the AI service.',
    'La autenticación interna con el servicio IA falló': 'Internal authentication with the AI service failed.',
    'Gemini rechazó la clave API o el acceso al modelo': 'The AI service API key or model access is not configured correctly.',
    'Gemini rechazó la solicitud (HTTP 400). Consulta el motivo en la consola de aiTrainingService.': 'The AI provider rejected the request. Ask the administrator to check the AI service diagnostics.',
    'Gemini no permite generar con la configuración actual del proyecto. Consulta el diagnóstico en la consola de aiTrainingService.': 'Generation is unavailable with the current AI project configuration. Contact the administrator.',
  }
  if (translations[detail]) return translations[detail]
  if (detail.includes('Finished basketball matches cannot end in a draw')) return 'Finished basketball matches cannot end in a draw.'
  if ([
    'The selection changed concurrently; refresh and retry',
    'All five players must currently belong to this team', 'Lineup not found',
    'Team does not participate in this match', 'This saved lineup is incomplete; select five players',
    'Only players can manage their availability', 'Player profile not found',
    'You must currently belong to a participating team', 'Availability can only change before a scheduled match',
    'This response belongs to a previous team', 'Only team coaches can view private availability',
  ].includes(detail)) return detail
  if ([
    'Standings conflict with existing records; refresh and retry',
    'Season totals exceed the standings storage limit',
    'The match changed concurrently; refresh and retry',
  ].includes(detail)) return detail
  if ([
    'Administrator access required', 'Competition not found', 'Competition data conflicts with existing records',
    'A competition with seasons cannot be deleted', 'Season start date must not follow its end date',
    'Season dates would exclude an existing match', 'One or more teams were not found',
    'One or more teams are already enrolled', 'Team enrollment not found',
    'An enrollment with matches or standings cannot be removed',
    'Only administrators and coaches can manage matches', 'You cannot manage this match',
    'Only administrators can create official matches', 'Official matches require a season',
    'Friendly matches must not have a season',
  ].includes(detail)) return detail
  if ([
    'Match not found', 'Season not found', 'Team not found', 'Only coaches can manage matches',
    'You must coach a participating team to manage this match', 'Only scheduled matches can be changed',
    'Season dates are invalid', 'Match date must fall within the season (UTC)',
    'Both teams must participate in the selected season', 'Match data conflicts with existing records',
    'The match has already been finished or cancelled; refresh the calendar',
    'One or both teams were not found', 'Calendar boundaries must include a timezone',
    'date_from must precede date_to',
  ].includes(detail)) return detail
  if (detail === 'Username is already taken') return 'That username is already taken. Choose another one.'
  if ([
    'You are already friends', 'A friend request is already pending',
    'This user already sent you a request; accept or reject the received request',
    'This friend request has already been answered', 'This friendship already exists',
    'Only the recipient can respond to this request', 'Friend request not found',
    'Friendship not found', 'User not found', 'Search usernames using letters, numbers and underscores',
  ].includes(detail)) return detail
  const missingExercise = detail.match(/^Ejercicio (\d+) no encontrado$/)
  if (missingExercise) return `Exercise ${missingExercise[1]} was not found.`
  const forbiddenExercise = detail.match(/^No puedes usar el ejercicio (\d+)$/)
  if (forbiddenExercise) return `You cannot use exercise ${forbiddenExercise[1]}.`
  if (['Name cannot be empty', 'Email already registered', 'Invalid email'].includes(detail)) return detail
  if (/^(Use a PNG|File exceeds the|Upload between|An item can have at most|Empty files are not allowed|Media not found|You cannot)/.test(detail)) return detail
  return fallbackError(status)
}

function errorMessage(data: unknown, status: number): string {
  if (data && typeof data === 'object' && 'detail' in data) {
    const detail = data.detail
    if (typeof detail === 'string') return englishDetail(detail, status)
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0]
      if (first && typeof first === 'object' && 'loc' in first && Array.isArray(first.loc) && first.loc.includes('username')) {
        if (first.loc.includes('query')) return 'Search using 1–24 letters, numbers or underscores.'
        return 'Use 3–24 letters, numbers or underscores for your username.'
      }
      if (first && typeof first === 'object' && 'msg' in first && typeof first.msg === 'string') {
        return englishDetail(first.msg, status)
      }
    }
  }
  return fallbackError(status)
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' })
  if (options.body !== undefined && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json')
  if (options.token) headers.set('Authorization', `Bearer ${options.token}`)

  let response: Response
  try {
    const base = options.service === 'communication' ? '/api/communication' : API_BASE
    response = await fetch(`${base}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : options.body instanceof FormData ? options.body : JSON.stringify(options.body),
      signal: options.signal,
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error
    throw new ApiError(0, 'Could not connect to BasketCoach. Check that the API Gateway is running.')
  }

  const text = await response.text()
  let data: unknown = null
  if (text) {
    try {
      data = JSON.parse(text) as unknown
    } catch {
      if (response.ok) throw new ApiError(502, 'The server returned an invalid response.')
    }
  }

  if (!response.ok) {
    const detail = options.service === 'communication' && data && typeof data === 'object' && 'detail' in data && typeof data.detail === 'string'
      ? data.detail : errorMessage(data, response.status)
    throw new ApiError(response.status, detail)
  }
  return data as T
}

export async function apiRequestBlob(path: string, options: ApiRequestOptions = {}): Promise<Blob> {
  const headers = new Headers()
  if (options.token) headers.set('Authorization', `Bearer ${options.token}`)
  let response: Response
  try {
    const base = options.service === 'communication' ? '/api/communication' : API_BASE
    response = await fetch(`${base}${path}`, { headers, signal: options.signal })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error
    throw new ApiError(0, 'Could not connect to BasketCoach. Check that the API Gateway is running.')
  }
  if (!response.ok) throw new ApiError(response.status, fallbackError(response.status))
  return response.blob()
}
