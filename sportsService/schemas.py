from datetime import datetime, date
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import AwareDatetime, BaseModel, BeforeValidator, EmailStr, Field, ConfigDict, PositiveInt, StrictBool, field_validator, model_validator
from models import UserRole, PlayerPosition, ExerciseCategory, TrainingCreationMode, AssignmentStatus, FriendRequestStatus, MatchStatus, MatchType, MatchAvailabilityStatus


def _normalize_username(value):
    return value.strip().lower() if isinstance(value, str) else value


Username = Annotated[
    str, BeforeValidator(_normalize_username),
    Field(min_length=3, max_length=24, pattern=r"^[a-z0-9_]{3,24}$"),
]


class UserCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6)
    role: Literal["coach", "player", "fan"]
    username: Username | None = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    username: str | None = None
    email: EmailStr
    role: UserRole
    is_active: bool
    created_at: datetime
    avatar_media_id: int | None = None


class UsernameUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    username: Username


class PublicUserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str | None
    avatar_media_id: int | None
    role: UserRole


class UserSearchResponse(BaseModel):
    items: list[PublicUserResponse]
    total: int
    limit: int
    offset: int


class PublicTeamResponse(BaseModel):
    id: int
    name: str
    category: str | None


class PublicProfileResponse(PublicUserResponse):
    team: PublicTeamResponse | None = None
    position: PlayerPosition | None = None
    jersey_number: int | None = None
    friendship_status: Literal["SELF", "NONE", "PENDING_SENT", "PENDING_RECEIVED", "FRIENDS"]
    friend_request_id: int | None = None


class FriendRequestCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    user_id: PositiveInt


class FriendRequestResponse(BaseModel):
    id: int
    sender: PublicUserResponse
    recipient: PublicUserResponse
    status: FriendRequestStatus
    created_at: datetime
    responded_at: datetime | None


class FriendRequestsResponse(BaseModel):
    received: list[FriendRequestResponse]
    sent: list[FriendRequestResponse]


class FriendResponse(PublicUserResponse):
    friends_since: datetime


class MediaAssetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    content_type: str
    media_type: str
    size_bytes: int
    created_at: datetime

class PlayerProfileUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    position: PlayerPosition | None = None
    height_cm: int | None = Field(default=None, gt=0)
    weight_kg: Decimal | None = Field(default=None, gt=0, max_digits=5, decimal_places=2)
    birth_date: date | None = None

class PlayerProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: int
    team_id: int | None
    jersey_number: int | None
    position: PlayerPosition | None
    height_cm: int | None
    weight_kg: Decimal | None
    birth_date: date | None
    strengths: str | None
    weaknesses: str | None

class TeamCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    category: str | None = Field(default=None, max_length=60)

class TeamResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    category: str | None
    coach_id: int | None
    invitation_code: str | None
    is_managed: bool
    created_at: datetime


class TeamJoinRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    invitation_code: str = Field(min_length=1, max_length=32)


class JoinedTeamResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    category: str | None


class TeamJoinResponse(BaseModel):
    message: str
    team: JoinedTeamResponse


class TeamPlayerResponse(BaseModel):
    user_id: int
    name: str
    jersey_number: int | None
    position: PlayerPosition | None
    height_cm: int | None
    weight_kg: Decimal | None
    strengths: str | None
    weaknesses: str | None
    avatar_media_id: int | None = None


class TeamPlayerDetailResponse(TeamPlayerResponse):
    team_id: int
    birth_date: date | None
    email: EmailStr
    is_active: bool
    created_at: datetime


class PlayerProfileCoachUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    jersey_number: int | None = Field(default=None, ge=0, le=99)
    strengths: str | None = None
    weaknesses: str | None = None


class ExerciseCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=120)
    description: str | None = None
    category: ExerciseCategory | None = None
    difficulty: str | None = None
    equipment: str | None = None


class ExerciseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str | None
    category: ExerciseCategory | None
    difficulty: str | None
    equipment: str | None
    created_by: int | None
    is_public: bool
    media_assets: list[MediaAssetResponse] = Field(default_factory=list)


class ExerciseVisibilityUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    is_public: StrictBool


class TrainingExerciseInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    exercise_id: int = Field(gt=0)
    duration: int | None = Field(default=None, gt=0)
    sets: int | None = Field(default=None, gt=0)
    repetitions: int | None = Field(default=None, gt=0)


class TrainingPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    date: AwareDatetime
    duration: int = Field(gt=0)
    exercises: list[TrainingExerciseInput] = Field(min_length=1)

    @field_validator("title")
    @classmethod
    def title_must_not_be_blank(cls, value: str) -> str:
        title = value.strip()
        if not title:
            raise ValueError("El título no puede estar vacío")
        return title


class TrainingCreate(TrainingPayload):
    team_id: int = Field(gt=0)


class TrainingUpdate(TrainingPayload):
    pass


class TrainingListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    team_id: int
    created_by: int
    title: str
    description: str | None
    date: datetime
    duration: int
    creation_mode: TrainingCreationMode


class TrainingExerciseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    exercise_order: int
    duration: int | None
    sets: int | None
    repetitions: int | None
    exercise: ExerciseResponse


class TrainingDetailResponse(TrainingListResponse):
    exercises: list[TrainingExerciseResponse]
    media_assets: list[MediaAssetResponse] = Field(default_factory=list)


class TrainingAssignmentCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    player_ids: list[PositiveInt] = Field(min_length=1)

    @field_validator("player_ids")
    @classmethod
    def player_ids_must_be_unique(cls, player_ids: list[int]) -> list[int]:
        if len(player_ids) != len(set(player_ids)):
            raise ValueError("La lista contiene jugadores repetidos")
        return player_ids


class TrainingAssignmentResponse(BaseModel):
    id: int
    training_id: int
    player_id: int
    player_name: str
    status: AssignmentStatus
    assigned_at: datetime
    completed_at: datetime | None


class PlayerTrainingResponse(BaseModel):
    assignment_id: int
    training_id: int
    title: str
    date: datetime
    team_id: int
    team_name: str
    status: AssignmentStatus
    assigned_at: datetime
    completed_at: datetime | None


class PlayerTrainingExerciseResponse(BaseModel):
    training_exercise_id: int
    exercise_order: int
    duration: int | None
    sets: int | None
    repetitions: int | None
    exercise: ExerciseResponse
    completed: bool
    completed_at: datetime | None


class PlayerTrainingDetailResponse(BaseModel):
    assignment_id: int
    training_id: int
    title: str
    description: str | None
    date: datetime
    duration: int
    status: AssignmentStatus
    assigned_at: datetime
    completed_at: datetime | None
    exercises: list[PlayerTrainingExerciseResponse]
    media_assets: list[MediaAssetResponse] = Field(default_factory=list)


class ExerciseProgressUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    completed: StrictBool


class ExerciseProgressResponse(BaseModel):
    assignment_id: int
    training_exercise_id: int
    completed: bool
    completed_at: datetime | None
    assignment_status: AssignmentStatus
    assignment_completed_at: datetime | None


class TrainingPlayerProgressResponse(BaseModel):
    assignment_id: int
    player_id: int
    player_name: str
    status: AssignmentStatus
    completed_exercises: int
    total_exercises: int
    progress_percent: float
    completed_at: datetime | None


class MatchCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    home_team_id: PositiveInt
    away_team_id: PositiveInt
    match_date: AwareDatetime
    location: str | None = Field(default=None, max_length=150)
    season_id: PositiveInt | None = None
    match_type: MatchType = MatchType.FRIENDLY

    @model_validator(mode="after")
    def different_teams(self):
        if self.home_team_id == self.away_team_id:
            raise ValueError("A team cannot play against itself")
        return self


class MatchUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    match_date: AwareDatetime | None = None
    location: str | None = Field(default=None, max_length=150)
    season_id: PositiveInt | None = None

    @model_validator(mode="after")
    def valid_patch(self):
        if not self.model_fields_set:
            raise ValueError("Provide at least one field to update")
        if "match_date" in self.model_fields_set and self.match_date is None:
            raise ValueError("Match date cannot be null")
        return self


class MatchResultUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    home_score: int = Field(strict=True, ge=0, le=2147483647)
    away_score: int = Field(strict=True, ge=0, le=2147483647)

    @model_validator(mode="after")
    def no_draw(self):
        if self.home_score == self.away_score:
            raise ValueError("Finished basketball matches cannot end in a draw")
        return self


class MatchTeamResponse(PublicTeamResponse):
    model_config = ConfigDict(from_attributes=True)

    coach_id: int | None


class MatchSeasonResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    start_date: date
    end_date: date
    competition_id: int


class MatchSeasonOption(MatchSeasonResponse):
    team_ids: list[int]


class MatchOptionsResponse(BaseModel):
    teams: list[MatchTeamResponse]
    seasons: list[MatchSeasonOption]


class MatchResponse(BaseModel):
    id: int
    home_team: MatchTeamResponse
    away_team: MatchTeamResponse
    match_date: datetime
    location: str | None
    season: MatchSeasonResponse | None
    home_score: int | None
    away_score: int | None
    status: MatchStatus
    can_manage: bool
    match_type: MatchType
    created_by: int | None


class MatchesResponse(BaseModel):
    items: list[MatchResponse]
    total: int
    limit: int
    offset: int


class CompetitionCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=150)
    category: str | None = Field(default=None, max_length=60)
    description: str | None = None


class CompetitionUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str | None = Field(default=None, min_length=1, max_length=150)
    category: str | None = Field(default=None, max_length=60)
    description: str | None = None

    @model_validator(mode="after")
    def valid_patch(self):
        if not self.model_fields_set or ("name" in self.model_fields_set and self.name is None):
            raise ValueError("Provide valid competition fields")
        return self


class CompetitionResponse(CompetitionCreate):
    model_config = ConfigDict(from_attributes=True)

    id: int


class SeasonCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    competition_id: PositiveInt
    name: str = Field(min_length=1, max_length=60)
    start_date: date
    end_date: date

    @model_validator(mode="after")
    def valid_dates(self):
        if self.start_date > self.end_date:
            raise ValueError("Season start date must not follow its end date")
        return self


class SeasonUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: str | None = Field(default=None, min_length=1, max_length=60)
    start_date: date | None = None
    end_date: date | None = None

    @model_validator(mode="after")
    def valid_patch(self):
        if not self.model_fields_set or any(getattr(self, field) is None for field in self.model_fields_set):
            raise ValueError("Provide non-null season fields")
        return self


class SeasonResponse(MatchSeasonResponse):
    competition: CompetitionResponse
    teams: list[MatchTeamResponse]


class SeasonTeamsCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    team_ids: list[PositiveInt] = Field(min_length=1, max_length=1000)

    @field_validator("team_ids")
    @classmethod
    def unique_teams(cls, ids: list[int]):
        if len(ids) != len(set(ids)):
            raise ValueError("Team IDs must be unique")
        return ids


class StandingResponse(BaseModel):
    season_team_id: int
    team: MatchTeamResponse
    position: int
    played: int
    wins: int
    losses: int
    points_for: int
    points_against: int
    point_difference: int


class StandingExcludedMatch(BaseModel):
    match_id: int
    reason: str


class SeasonStandingsResponse(BaseModel):
    season_id: int
    season_name: str
    competition_id: int
    ordering: str
    items: list[StandingResponse]
    excluded_matches: list[StandingExcludedMatch]


CourtPosition = Literal["PG", "SG", "SF", "PF", "C"]


class LineupSlot(BaseModel):
    model_config = ConfigDict(extra="forbid")
    player_id: PositiveInt
    court_position: CourtPosition


class FivePlayers(BaseModel):
    model_config = ConfigDict(extra="forbid")
    players: list[LineupSlot] = Field(min_length=5, max_length=5)

    @field_validator("players")
    @classmethod
    def unique_slots(cls, players):
        if len({p.player_id for p in players}) != 5 or len({p.court_position for p in players}) != 5:
            raise ValueError("Select five different players and five different court positions")
        return players


class LineupWrite(FivePlayers):
    name: str = Field(min_length=1, max_length=120)

    @field_validator("name")
    @classmethod
    def nonblank_name(cls, value):
        if not value.strip():
            raise ValueError("Lineup name is required")
        return value.strip()


class MatchLineupWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")
    lineup_id: PositiveInt | None = None
    players: list[LineupSlot] | None = None

    @model_validator(mode="after")
    def valid_selection(self):
        if self.players is not None:
            FivePlayers(players=self.players)
        elif self.lineup_id is None:
            raise ValueError("Provide a saved lineup or five players")
        return self


class CourtPlayerResponse(BaseModel):
    player_id: int
    name: str
    position: str | None
    avatar_media_id: int | None
    court_position: str | None


class LineupResponse(BaseModel):
    id: int
    team_id: int
    name: str
    players: list[CourtPlayerResponse]
    is_complete: bool


class MatchLineupResponse(BaseModel):
    match_id: int
    team_id: int
    players: list[CourtPlayerResponse]
    is_complete: bool


class AvailabilityWrite(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    status: Literal["AVAILABLE", "UNAVAILABLE", "DOUBTFUL"]
    comment: str | None = Field(default=None, max_length=1000)


class PlayerAvailabilityResponse(BaseModel):
    player_id: int
    name: str
    position: str | None
    avatar_media_id: int | None
    status: MatchAvailabilityStatus
    comment: str | None


class TeamAvailabilityResponse(BaseModel):
    team_id: int
    team_name: str
    counts: dict[MatchAvailabilityStatus, int]
    players: list[PlayerAvailabilityResponse]


class PlayerMatchResponse(BaseModel):
    match: MatchResponse
    team_id: int | None
    status: MatchAvailabilityStatus
    comment: str | None
    can_respond: bool


StatCount = Annotated[int, Field(strict=True, ge=0, le=2147483647)]


class PlayerStatsValues(BaseModel):
    model_config = ConfigDict(extra="forbid")
    points: StatCount
    rebounds: StatCount
    assists: StatCount
    steals: StatCount
    blocks: StatCount
    turnovers: StatCount
    fouls: StatCount
    # Whole minutes; prototype guard allowing overtime, no assumed 40min limit.
    minutes: Annotated[int, Field(strict=True, ge=0, le=120)]


class PlayerStatsWrite(PlayerStatsValues):
    team_id: PositiveInt


class PlayerStatsBatchItem(PlayerStatsValues):
    player_id: PositiveInt


class PlayerStatsBatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    players: list[PlayerStatsBatchItem] = Field(min_length=1, max_length=100)

    @field_validator("players")
    @classmethod
    def unique_players(cls, players):
        if len({p.player_id for p in players}) != len(players):
            raise ValueError("Player IDs must be unique")
        return players


class StatsTotals(BaseModel):
    points: int = 0
    rebounds: int = 0
    assists: int = 0
    steals: int = 0
    blocks: int = 0
    turnovers: int = 0
    fouls: int | None = None
    minutes: int | None = None


class StatsAverages(BaseModel):
    points: float | None = None
    rebounds: float | None = None
    assists: float | None = None
    steals: float | None = None
    blocks: float | None = None
    turnovers: float | None = None
    fouls: float | None = None
    minutes: float | None = None


class StatsRecord(StatsTotals):
    id: int
    player_id: int
    team_id: int | None


class MatchStatsPlayerResponse(BaseModel):
    player_id: int
    name: str
    position: str | None
    avatar_media_id: int | None
    is_current_member: bool
    is_starter: bool
    can_edit: bool
    stats: StatsRecord | None


class MatchTeamStatsResponse(BaseModel):
    team: MatchTeamResponse
    players: list[MatchStatsPlayerResponse]
    recorded_points: int
    official_score: int | None
    score_warning: bool


class MatchStatsResponse(BaseModel):
    match: MatchResponse
    teams: list[MatchTeamStatsResponse]
    unattributed_players: list[MatchStatsPlayerResponse] = Field(default_factory=list)


class StatsSummary(BaseModel):
    player_id: int
    name: str
    avatar_media_id: int | None
    is_current_member: bool | None = None
    games: int
    totals: StatsTotals
    averages: StatsAverages
    recorded: dict[str, int]


class StatsHistoryItem(BaseModel):
    match: MatchResponse
    team: MatchTeamResponse | None
    stats: StatsRecord


class PlayerStatsResponse(StatsSummary):
    history: list[StatsHistoryItem]
    limit: int
    offset: int


class TeamStatsResponse(BaseModel):
    team: MatchTeamResponse
    players: list[StatsSummary]
