// English source keys; Spanish and Basque values. API values and user content
// are never translated. Keep placeholders identical across the three languages.
const rows = `
Points|Puntos|Puntuak
Rebounds|Rebotes|Erreboteak
Assists|Asistencias|Asistentziak
Steals|Robos|Baloi-lapurretak
Blocks|Tapones|Txapelak
Turnovers|P?rdidas de bal?n|Baloi-galerak
Personal fouls|Faltas personales|Falta pertsonalak
All seasons|Todas las temporadas|Denboraldi guztiak
All match types|Todos los tipos de partido|Partida mota guztiak
Recorded match trends|Evoluci?n de los partidos registrados|Erregistratutako partiden bilakaera
This page's recorded games, in chronological order.|Partidos registrados de esta p?gina, en orden cronol?gico.|Orrialde honetako partida erregistratuak, ordena kronologikoan.
Statistic|Estad?stica|Estatistika
{0} per recorded match|{0} por partido registrado|{0} erregistratutako partida bakoitzeko
Sporting statistics|Estad?sticas deportivas|Kirol-estatistikak
Loading statistics...|Cargando estad?sticas...|Estatistikak kargatzen...
No statistics have been recorded for this selection. Your coach records participation after a match finishes.|No hay estad?sticas registradas para esta selecci?n. Tu entrenador registra la participaci?n tras finalizar el partido.|Ez dago estatistikarik erregistratuta hautaketa honetarako. Entrenatzaileak partida amaitu ondoren erregistratzen du parte-hartzea.
Recorded games|Partidos registrados|Erregistratutako partidak
Only matches with an explicit statistics record count.|Solo cuentan los partidos con estad?sticas registradas expresamente.|Berariaz estatistikak erregistratuta dituzten partidak baino ez dira zenbatzen.
{0} per game|{0} por partido|{0} partida bakoitzeko
Total: {0}|Total: {0}|Guztira: {0}
Career totals for this selection|Totales de trayectoria para esta selecci?n|Ibilbideko guztizkoak hautaketa honetarako
Missing historical values are excluded from their average, rather than counted as zero.|Los valores hist?ricos desconocidos se excluyen de su media, en lugar de contarse como cero.|Ezagutzen ez diren balio historikoak batezbestekotik kanpo uzten dira, zero gisa zenbatu beharrean.
Average: {0}|Media: {0}|Batezbestekoa: {0}
Recorded match history|Historial de partidos registrados|Erregistratutako partiden historia
Historical team unknown|Equipo hist?rico desconocido|Talde historikoa ezezaguna
Match statistics|Estad?sticas del partido|Partidako estatistikak
Recorded player points: {0}. Official team score: {1}.|Puntos registrados de jugadores: {0}. Marcador oficial del equipo: {1}.|Jokalarien puntu erregistratuak: {0}. Taldearen markagailu ofiziala: {1}.
Player points differ from the team score. Statistics may be incomplete; saving is still allowed.|Los puntos de los jugadores no coinciden con el marcador del equipo. Las estad?sticas pueden estar incompletas; puedes guardar igualmente.|Jokalarien puntuak eta taldearen markagailua ez datoz bat. Estatistikak osatu gabe egon daitezke; gorde dezakezu hala ere.
Select only players who actually participated. Starters and availability do not create records. Unselected existing records are kept.|Selecciona solo a quienes participaron realmente. Ser titular o estar disponible no crea registros. Los registros existentes no seleccionados se conservan.|Hautatu benetan parte hartu zuten jokalariak soilik. Titularra izateak edo eskuragarri egoteak ez du erregistrorik sortzen. Hautatu gabeko lehengo erregistroak mantentzen dira.
Statistics saved.|Estad?sticas guardadas.|Estatistikak gorde dira.
Save row|Guardar fila|Gorde errenkada
Save statistics for {0}|Guardar estad?sticas de {0}|Gorde {0} jokalariaren estatistikak
Selected starter|Titular seleccionado|Hautatutako titularra
Other player|Otro jugador|Beste jokalari bat
Former player|Exjugador del equipo|Taldeko jokalari ohia
{0}: {1}|{0}: {1}|{0}: {1}
No players or recorded statistics for this team.|No hay jugadores ni estad?sticas registradas para este equipo.|Ez dago jokalaririk edo estatistika erregistraturik talde honetarako.
Whole minutes from 0 to 120. All fields are required for selected rows.|Minutos enteros de 0 a 120. Todos los campos son obligatorios en las filas seleccionadas.|Minutu osoak, 0tik 120ra. Hautatutako errenkadetako eremu guztiak bete behar dira.
Save selected statistics|Guardar estad?sticas seleccionadas|Gorde hautatutako estatistikak
Statistics are read-only until the match is finished, and after cancellation.|Las estad?sticas son de solo lectura hasta finalizar el partido y despu?s de cancelarlo.|Estatistikak irakurtzeko soilik dira partida amaitu arte eta bertan behera utzi ondoren.
These legacy records are preserved without guessing their historical team.|Estos registros antiguos se conservan sin suponer su equipo hist?rico.|Erregistro zahar hauek mantendu egiten dira, haien talde historikoa asmatu gabe.
PLAYER PERFORMANCE|RENDIMIENTO DEL JUGADOR|JOKALARIAREN ERRENDIMENDUA
Team statistics|Estad?sticas del equipo|Taldearen estatistikak
Record real participation after each match and compare your players' performance.|Registra la participaci?n real tras cada partido y compara el rendimiento de tus jugadores.|Erregistratu partida bakoitzeko benetako parte-hartzea eta alderatu jokalarien errendimendua.
Consult team and match statistics. Sporting records remain managed by each team's coach.|Consulta estad?sticas de equipos y partidos. Los datos deportivos los gestiona el entrenador de cada equipo.|Kontsultatu talde eta partiden estatistikak. Talde bakoitzeko entrenatzaileak kudeatzen ditu kirol-datuak.
No teams available.|No hay equipos disponibles.|Ez dago talde erabilgarririk.
Player comparison|Comparaci?n de jugadores|Jokalarien alderaketa
Display|Mostrar|Erakutsi
Averages|Medias|Batezbestekoak
Totals|Totales|Guztizkoak
Finished matches|Partidos finalizados|Amaitutako partidak
Open a match to consult its records or enter statistics for actual participants.|Abre un partido para consultar sus registros o introducir estad?sticas de quienes participaron.|Ireki partida bat haren erregistroak kontsultatzeko edo parte hartu zutenen estatistikak sartzeko.
No finished matches for these filters.|No hay partidos finalizados con estos filtros.|Ez dago amaitutako partidarik iragazki hauekin.
Explore recorded games, totals and trends. Only authorized sporting records are shown.|Consulta partidos registrados, totales y evoluci?n. Solo se muestran datos deportivos autorizados.|Kontsultatu partida erregistratuak, guztizkoak eta bilakaera. Baimendutako kirol-datuak soilik erakusten dira.
Enter non-negative whole numbers. Minutes must be between 0 and 120.|Introduce n?meros enteros no negativos. Los minutos deben estar entre 0 y 120.|Sartu zenbaki oso ez-negatiboak. Minutuak 0 eta 120 artekoak izan behar dira.
Select different players to save their statistics.|Selecciona jugadores distintos para guardar sus estad?sticas.|Hautatu jokalari desberdinak haien estatistikak gordetzeko.
Competition and season filters only include official matches|Los filtros de competici?n y temporada solo incluyen partidos oficiales|Lehiaketa eta denboraldi iragazkiek partida ofizialak soilik hartzen dituzte
Season does not belong to the selected competition|La temporada no pertenece a la competici?n seleccionada|Denboraldia ez da hautatutako lehiaketakoa
Individual statistics are private|Las estad?sticas individuales son privadas|Banakako estatistikak pribatuak dira
You can only read your own statistics|Solo puedes consultar tus propias estad?sticas|Zure estatistikak bakarrik kontsulta ditzakezu
You cannot read this player's statistics|No puedes consultar las estad?sticas de este jugador|Ezin dituzu jokalari honen estatistikak kontsultatu
Only players can read their personal statistics|Solo los jugadores pueden consultar sus estad?sticas personales|Jokalariek bakarrik kontsulta ditzakete beren estatistika pertsonalak
The team filter must match the requested team|El filtro de equipo debe coincidir con el equipo solicitado|Talde-iragazkiak eskatutako taldearekin bat etorri behar du
Only team coaches and administrators can view match statistics|Solo los entrenadores del equipo y administradores pueden consultar las estad?sticas del partido|Taldeko entrenatzaileek eta administratzaileek bakarrik kontsulta ditzakete partidako estatistikak
Statistics can only be saved for finished matches|Solo se pueden guardar estad?sticas de partidos finalizados|Amaitutako partidetako estatistikak soilik gorde daitezke
The recorded team cannot be changed; legacy records need verified affiliation|No se puede cambiar el equipo registrado; los registros antiguos necesitan verificar su equipo|Ezin da erregistratutako taldea aldatu; erregistro zaharretan taldea egiaztatu behar da
Initial statistics require a current member of this team|Las estad?sticas iniciales requieren que el jugador pertenezca actualmente al equipo|Hasierako estatistiketarako jokalariak une honetan taldekoa izan behar du
Statistics changed concurrently; refresh and retry|Las estad?sticas cambiaron durante la operaci?n; actualiza e int?ntalo de nuevo|Estatistikak aldatu dira eragiketan; eguneratu eta saiatu berriro
Team lineups|Quintetos del equipo|Taldearen boskoteak
Starting five|Cinco titulares|Hasierako boskotea
Basket at the bottom|Canasta en la parte inferior|Saskia behealdean
Basketball court: five tactical positions|Cancha de baloncesto: cinco posiciones t?cticas|Saskibaloi-kantxa: bost kokapen taktiko
Choose player for {0}|Elegir jugador para {0}|Hautatu jokalaria: {0}
Saved selection. Player names and positions reflect the selection at the time.|Selecci?n guardada. Los nombres y posiciones corresponden al momento de la selecci?n.|Gordetako hautaketa. Izenak eta posizioak hautaketaren unekoak dira.
Tap a position to choose a player. Tactical slots do not restrict natural positions.|Pulsa una posici?n para elegir un jugador. Las posiciones t?cticas no restringen las posiciones naturales.|Sakatu kokapen bat jokalaria aukeratzeko. Kokapen taktikoek ez dituzte posizio naturalak mugatzen.
Selected players marked unavailable: {0}. You can still save this selection.|Jugadores seleccionados no disponibles: {0}. Puedes guardar esta selecci?n igualmente.|Hautatutako jokalari ez eskuragarriak: {0}. Hautaketa gorde dezakezu hala ere.
Check attendance with these doubtful players: {0}.|Confirma la asistencia de estos jugadores con dudas: {0}.|Berretsi zalantzan dauden jokalari hauen asistentzia: {0}.
Search players|Buscar jugadores|Bilatu jokalariak
Already selected: {0}|Ya seleccionado: {0}|Dagoeneko hautatuta: {0}
There are no players on this team yet.|Este equipo todav?a no tiene jugadores.|Talde honek ez du jokalaririk oraindik.
Clear position|Vaciar posici?n|Hustu kokapena
No response|Sin respuesta|Erantzunik gabe
Available|Disponible|Eskuragarri
Doubtful|Con dudas|Zalantzan
Discard unsaved lineup changes?|?Descartar los cambios del quinteto sin guardar?|Gorde gabeko boskotearen aldaketak baztertu?
Delete this reusable lineup? Match selections will be kept.|?Eliminar este quinteto reutilizable? Se conservar?n las selecciones de los partidos.|Boskote berrerabilgarri hau ezabatu? Partidetako hautaketak mantenduko dira.
GAME PLAN|PLAN DE JUEGO|JOKO-PLANA
Build reusable starting fives, then adapt them for each match.|Crea quintetos reutilizables y ad?ptalos a cada partido.|Sortu boskote berrerabilgarriak eta egokitu partida bakoitzera.
Loading...|Cargando...|Kargatzen...
Create a team to start building lineups.|Crea un equipo para empezar a preparar quintetos.|Sortu talde bat boskoteak prestatzen hasteko.
Lineup name|Nombre del quinteto|Boskotearen izena
e.g. Defensive five|Ej. Quinteto defensivo|Adib. Defentsako boskotea
This lineup is incomplete after a roster change. Choose five current players and save it again.|Este quinteto ha quedado incompleto tras un cambio en la plantilla. Elige cinco jugadores actuales y vuelve a guardarlo.|Boskotea osatu gabe geratu da plantillako aldaketa baten ondoren. Hautatu egungo bost jokalari eta gorde berriro.
Unsaved changes|Cambios sin guardar|Gorde gabeko aldaketak
No unsaved changes|Sin cambios pendientes|Ez dago gorde gabeko aldaketarik
Save lineup|Guardar quinteto|Gorde boskotea
Saved lineups|Quintetos guardados|Gordetako boskoteak
New lineup|Nuevo quinteto|Boskote berria
Ready|Listo|Prest
Needs review|Necesita revisi?n|Berrikusi behar da
No saved lineups yet.|Todav?a no hay quintetos guardados.|Ez dago gordetako boskoterik oraindik.
Delete lineup|Eliminar quinteto|Ezabatu boskotea
Availability is shown when preparing a specific match.|La disponibilidad se muestra al preparar un partido concreto.|Eskuragarritasuna partida zehatz bat prestatzean erakusten da.
Lineup saved.|Quinteto guardado.|Boskotea gorde da.
Lineup deleted.|Quinteto eliminado.|Boskotea ezabatu da.
Clear the starters for this match?|?Quitar los titulares de este partido?|Partida honetako titularrak kendu?
MATCH PREPARATION|PREPARACI?N DEL PARTIDO|PARTIDAREN PRESTAKETA
Back to matches|Volver a partidos|Itzuli partidetara
Load a saved lineup|Cargar un quinteto guardado|Kargatu gordetako boskotea
Replace the current selection with this saved lineup?|?Sustituir la selecci?n actual por este quinteto guardado?|Uneko hautaketa gordetako boskote honekin ordezkatu?
Choose a saved lineup|Elige un quinteto guardado|Aukeratu gordetako boskotea
Save starters|Guardar titulares|Gorde titularrak
Clear starters|Quitar titulares|Kendu titularrak
Read-only selection. Only the team's coach can change starters while the match is scheduled.|Selecci?n de solo lectura. Solo el entrenador del equipo puede cambiar los titulares mientras el partido est? programado.|Irakurtzeko soilik. Taldearen entrenatzaileak bakarrik alda ditzake titularrak partida programatuta dagoen bitartean.
No starters were saved for this team.|No se guardaron titulares para este equipo.|Ez da titularrik gorde talde honetarako.
Match availability|Disponibilidad para partidos|Partidetarako eskuragarritasuna
Responses and comments are private to the player and their coach.|Las respuestas y comentarios son privados para el jugador y su entrenador.|Erantzunak eta iruzkinak jokalariarentzat eta haren entrenatzailearentzat pribatuak dira.
Starting five saved.|Titulares guardados.|Titularrak gorde dira.
Starting five cleared.|Titulares retirados.|Titularrak kendu dira.
Your availability|Tu disponibilidad|Zure eskuragarritasuna
Private comment (optional)|Comentario privado (opcional)|Iruzkin pribatua (aukerakoa)
e.g. I may arrive late|Ej. Puede que llegue tarde|Adib. Berandu irits naiteke
Availability saved.|Disponibilidad guardada.|Eskuragarritasuna gorde da.
Save availability|Guardar disponibilidad|Gorde eskuragarritasuna
My match availability|Mi disponibilidad para partidos|Nire partidetarako eskuragarritasuna
Let your coach know whether you can attend. Your comments stay private.|Indica a tu entrenador si puedes asistir. Tus comentarios ser?n privados.|Jakinarazi entrenatzaileari joan zaitezkeen. Zure iruzkinak pribatuak izango dira.
Upcoming matches|Pr?ximos partidos|Hurrengo partidak
Response history|Historial de respuestas|Erantzunen historia
No comment|Sin comentario|Iruzkinik gabe
Historical response. Changes are no longer available.|Respuesta hist?rica. Ya no se puede modificar.|Erantzun historikoa. Ezin da gehiago aldatu.
No upcoming matches for your current team.|No hay pr?ximos partidos de tu equipo actual.|Ez dago hurrengo partidarik zure egungo taldearentzat.
No previous responses yet.|Todav?a no hay respuestas anteriores.|Oraindik ez dago aurreko erantzunik.
Confirm match availability|Confirmar disponibilidad|Berretsi eskuragarritasuna
View starters|Ver titulares|Ikusi titularrak
Starters & availability|Titulares y disponibilidad|Titularrak eta eskuragarritasuna
The selection changed concurrently; refresh and retry|La selecci?n cambi? durante la operaci?n; actualiza e int?ntalo de nuevo|Hautaketa aldatu da eragiketan; eguneratu eta saiatu berriro
All five players must currently belong to this team|Los cinco jugadores deben pertenecer actualmente a este equipo|Bost jokalariek une honetan talde honetakoak izan behar dute
Lineup not found|Quinteto no encontrado|Ez da boskotea aurkitu
Team does not participate in this match|El equipo no participa en este partido|Taldeak ez du partida honetan parte hartzen
This saved lineup is incomplete; select five players|Este quinteto guardado est? incompleto; elige cinco jugadores|Gordetako boskote hau osatu gabe dago; hautatu bost jokalari
Only players can manage their availability|Solo los jugadores pueden gestionar su disponibilidad|Jokalariek bakarrik kudea dezakete beren eskuragarritasuna
Player profile not found|Perfil de jugador no encontrado|Ez da jokalariaren profila aurkitu
You must currently belong to a participating team|Debes pertenecer actualmente a uno de los equipos participantes|Une honetan parte hartzen duen talde batekoa izan behar duzu
Availability can only change before a scheduled match|La disponibilidad solo se puede cambiar antes de un partido programado|Eskuragarritasuna programatutako partida hasi aurretik soilik alda daiteke
This response belongs to a previous team|Esta respuesta pertenece a un equipo anterior|Erantzun hau aurreko talde batekoa da
Only team coaches can view private availability|Solo los entrenadores del equipo pueden ver la disponibilidad privada|Taldearen entrenatzaileek bakarrik ikus dezakete eskuragarritasun pribatua
Add|Añadir|Gehitu
Add friend|Añadir amigo|Gehitu laguna
Add photos or videos|Añadir fotos o vídeos|Gehitu argazkiak edo bideoak
Competition|Competición|Lehiaketa
Find people|Buscar personas|Bilatu pertsonak
New session|Nueva sesión|Saio berria
Season|Temporada|Denboraldia
A fresh conversation|Una nueva conversación|Elkarrizketa berria
A little quiet here|Esto está un poco tranquilo|Lasai dago hemen
Administration|Administración|Administrazioa
AI|IA|AA
AI assistant|Asistente de IA|AA laguntzailea
AWAY|VISITANTE|KANPOKOA
HOME|LOCAL|ETXEKOA
Accept|Aceptar|Onartu
Accept friend request from {0}|Aceptar solicitud de amistad de {0}|Onartu {0} erabiltzailearen lagun-eskaera
Account created|Cuenta creada|Kontua sortuta
Account created. You can now log in.|Cuenta creada. Ya puedes iniciar sesión.|Kontua sortu da. Orain saioa has dezakezu.
Account overview|Resumen de la cuenta|Kontuaren laburpena
Active player|Jugador activo|Jokalari aktiboa
Add a comment (optional)...|Añade un comentario (opcional)...|Gehitu iruzkin bat (aukerakoa)...
Add at least one exercise from the catalogue.|Añade al menos un ejercicio del catálogo.|Gehitu katalogoko ariketa bat gutxienez.
Administrators manage official fixtures. Coaches manage their own friendlies. Corrected or cancelled official results update the standings automatically.|Los administradores gestionan los partidos oficiales. Los entrenadores, sus amistosos. Corregir o cancelar un resultado oficial actualiza la clasificación automáticamente.|Administratzaileek partida ofizialak kudeatzen dituzte, eta entrenatzaileek beren lagunartekoak. Emaitza ofizial bat zuzentzeak edo ezeztatzeak sailkapena automatikoki eguneratzen du.
Agenda|Agenda|Agenda
All available teams are already enrolled.|Todos los equipos disponibles ya están inscritos.|Eskuragarri dauden talde guztiak izena emanda daude.
All categories|Todas las categorías|Kategoria guztiak
All competitions|Todas las competiciones|Lehiaketa guztiak
All my sessions|Todas mis sesiones|Nire saio guztiak
All seasons & friendlies|Todas las temporadas y amistosos|Denboraldi eta lagunarteko guztiak
All statuses|Todos los estados|Egoera guztiak
All teams|Todos los equipos|Talde guztiak
All types|Todos los tipos|Mota guztiak
Already part of the team?|¿Ya formas parte del equipo?|Dagoeneko taldeko kidea zara?
Answer incoming requests and check the ones you have sent.|Responde a las solicitudes recibidas y consulta las enviadas.|Erantzun jasotako eskaerei eta ikusi bidalitakoak.
Assign session|Asignar sesión|Esleitu saioa
Assign to players|Asignar a jugadores|Esleitu jokalariei
Assigned sessions keep their history and cannot be edited or deleted.|Las sesiones asignadas conservan su historial y no pueden editarse ni eliminarse.|Esleitutako saioek historia gordetzen dute eta ezin dira editatu edo ezabatu.
Assignments|Asignaciones|Esleipenak
At least 6 characters|Al menos 6 caracteres|Gutxienez 6 karaktere
Attach an image or video|Adjuntar una imagen o un vídeo|Erantsi irudi bat edo bideo bat
Attachments unavailable: {0}|Adjuntos no disponibles: {0}|Eranskinak ez daude eskuragarri: {0}
Away score|Puntos del visitante|Kanpokoaren puntuak
Away team|Equipo visitante|Kanpoko taldea
BASKETCOACH /|BASKETCOACH /|BASKETCOACH /
BC|BC|BC
BETTER TOGETHER|MEJOR EN EQUIPO|ELKARREKIN HOBETO
Back|Volver|Atzera
Back on the court.|Vuelve a la cancha.|Itzuli kantxara.
Back to conversations|Volver a las conversaciones|Itzuli elkarrizketetara
BasketCoach|BasketCoach|BasketCoach
BasketCoach brings together the people who plan the game, play it and never stop following it.|BasketCoach reúne a quienes preparan el juego, lo juegan y lo siguen con pasión.|BasketCoach-ek partida prestatzen, jokatzen eta pasioz jarraitzen duten pertsonak elkartzen ditu.
BasketCoach, go to home|BasketCoach, ir al inicio|BasketCoach, joan hasierara
Before you save|Antes de guardar|Gorde aurretik
Browse and create private exercises|Consulta y crea ejercicios privados|Ikusi eta sortu ariketa pribatuak
Browse by name or category, create exercises and share your drills with the community.|Busca por nombre o categoría, crea ejercicios y compártelos con la comunidad.|Bilatu izenez edo kategoriaren arabera, sortu ariketak eta partekatu komunitatearekin.
Catalogue|Catálogo|Katalogoa
COACH DASHBOARD|PANEL DEL ENTRENADOR|ENTRENATZAILEAREN PANELA
Community|Comunidad|Komunitatea
Calendar|Calendario|Egutegia
Cancel|Cancelar|Utzi
Cancel match|Cancelar partido|Ezeztatu partida
Cancelling...|Cancelando...|Ezeztatzen...
Catalogue #{0}|Catálogo n.º {0}|Katalogoa: {0}
Catalogue only|Solo catálogo|Katalogokoak bakarrik
Catalogue visibility|Visibilidad en el catálogo|Katalogoko ikusgaitasuna
Category|Categoría|Kategoria
Category not set|Categoría sin definir|Kategoria zehaztu gabe
Chat image|Imagen del chat|Txateko irudia
Checking connection...|Comprobando conexión...|Konexioa egiaztatzen...
Checking your connection...|Comprobando tu conexión...|Zure konexioa egiaztatzen...
Checking your friendship...|Comprobando la amistad...|Lagun-harremana egiaztatzen...
Checking your session...|Comprobando tu sesión...|Zure saioa egiaztatzen...
Choose a competition|Elige una competición|Aukeratu lehiaketa bat
Choose a friend and take the conversation off the court.|Elige un amigo y sigue la conversación fuera de la cancha.|Aukeratu lagun bat eta jarraitu elkarrizketa kantxatik kanpo.
Choose a season|Elige una temporada|Aukeratu denboraldi bat
Choose a team|Elige un equipo|Aukeratu talde bat
Choose a username so others can find you.|Elige un alias para que otros puedan encontrarte.|Aukeratu erabiltzaile-izen bat besteek aurki zaitzaten.
Choose an optional alias so other users can find you.|Puedes elegir un alias para que otros usuarios te encuentren.|Aukeratu ezizena, nahi baduzu, beste erabiltzaileek aurki zaitzaten.
Choose one of your teams. Only the creator and administrators can manage this friendly.|Elige uno de tus equipos. Solo su creador y los administradores pueden gestionar este amistoso.|Aukeratu zure taldeetako bat. Sortzaileak eta administratzaileek soilik kudea dezakete lagunarteko hau.
Choose photo|Elegir foto|Aukeratu argazkia
Close|Cerrar|Itxi
Close and return home|Cerrar y volver al inicio|Itxi eta itzuli hasierara
Close dialog|Cerrar ventana|Itxi leihoa
Coach evaluation|Evaluación del entrenador|Entrenatzailearen ebaluazioa
Coming up|Próximamente|Hurrengoak
Competition-specific tie-break rules will be added later.|Las reglas de desempate de cada competición se añadirán más adelante.|Lehiaketa bakoitzaren berdinketa hausteko arauak geroago gehituko dira.
Competitions|Competiciones|Lehiaketak
Competitions & seasons|Competiciones y temporadas|Lehiaketak eta denboraldiak
Completed|Completado|Osatuta
Completed: {0}|Completado: {0}|Osatuta: {0}
Confirm cancellation|Confirmar cancelación|Berretsi ezeztapena
Confirm removal|Confirmar eliminación|Berretsi kentzea
Confirm result|Confirmar resultado|Berretsi emaitza
Connect with coaches, players and fans using their public usernames.|Conecta con entrenadores, jugadores y aficionados mediante sus alias públicos.|Jarri harremanetan entrenatzaileekin, jokalariekin eta zaleekin haien erabiltzaile-izen publikoen bidez.
Connection|Conexión|Konexioa
Conversation history|Historial de la conversación|Elkarrizketaren historia
Conversations|Conversaciones|Elkarrizketak
Correct result|Corregir resultado|Zuzendu emaitza
Could not check your friendship:|No se pudo comprobar la amistad:|Ezin izan da lagun-harremana egiaztatu:
Could not refresh your connection:|No se pudo actualizar la conexión:|Ezin izan da konexioa eguneratu:
Could not refresh your friendships:|No se pudieron actualizar tus amistades:|Ezin izan dira zure lagun-harremanak eguneratu:
Could not verify your friendship.|No se pudo verificar la amistad.|Ezin izan da lagun-harremana egiaztatu.
Create a team|Crear un equipo|Sortu talde bat
Create a team before scheduling your first match.|Crea un equipo antes de programar tu primer partido.|Sortu talde bat lehen partida programatu aurretik.
Create a team first|Primero crea un equipo|Sortu talde bat lehenik
Create a team from My teams first.|Primero crea un equipo en Mis equipos.|Sortu talde bat Nire taldeak atalean lehenik.
Create account|Crear cuenta|Sortu kontua
Create exercise|Crear ejercicio|Sortu ariketa
Create manual sessions, review AI sessions and track your team's assignments.|Crea sesiones manuales, revisa las de IA y sigue las asignaciones del equipo.|Sortu eskuzko saioak, berrikusi AA bidezkoak eta jarraitu taldearen esleipenak.
Create my account|Crear mi cuenta|Sortu nire kontua
Create team|Crear equipo|Sortu taldea
Create your account and find your place in BasketCoach.|Crea tu cuenta y encuentra tu sitio en BasketCoach.|Sortu zure kontua eta aurkitu zure lekua BasketCoach-en.
Created manually or with AI, private or public|Creados manualmente o con IA, privados o públicos|Eskuz edo AA bidez sortuak, pribatuak edo publikoak
Created with AI|Creado con IA|AA bidez sortua
Creating account...|Creando cuenta...|Kontua sortzen...
Current membership|Pertenencia actual|Uneko kidetza
Current team|Equipo actual|Uneko taldea
Dashboard navigation|Navegación del panel|Paneleko nabigazioa
Date & time|Fecha y hora|Data eta ordua
Date and time|Fecha y hora|Data eta ordua
Date of birth|Fecha de nacimiento|Jaiotze-data
Delete|Eliminar|Ezabatu
Delete session|Eliminar sesión|Ezabatu saioa
Delete the training session "{0}"?|¿Eliminar la sesión de entrenamiento «{0}»?|«{0}» entrenamendu-saioa ezabatu?
Delete {0}? Competitions that contain seasons cannot be deleted.|¿Eliminar {0}? Las competiciones con temporadas no se pueden eliminar.|{0} ezabatu? Denboraldiak dituzten lehiaketak ezin dira ezabatu.
Description|Descripción|Deskribapena
Desired duration (min)|Duración deseada (min)|Nahi duzun iraupena (min)
Difficulty|Dificultad|Zailtasuna
Difficulty not set|Dificultad sin definir|Zailtasuna zehaztu gabe
Discard|Descartar|Baztertu
Dismiss|Descartar|Itxi
Don't have an account yet?|¿Todavía no tienes cuenta?|Oraindik ez duzu konturik?
Edit|Editar|Editatu
Edit competition|Editar competición|Editatu lehiaketa
Edit manual session|Editar sesión manual|Editatu eskuzko saioa
Edit match|Editar partido|Editatu partida
Edit my profile|Editar mi perfil|Editatu nire profila
Edit player|Editar jugador|Editatu jokalaria
Edit profile|Editar perfil|Editatu profila
Edit season|Editar temporada|Editatu denboraldia
Edit session|Editar sesión|Editatu saioa
Email|Correo electrónico|Helbide elektronikoa
Email address|Correo electrónico|Helbide elektronikoa
End date|Fecha de fin|Amaiera-data
Enroll existing teams|Inscribir equipos existentes|Inskribatu lehendik dauden taldeak
Enroll selected{0}|Inscribir seleccionados{0}|Inskribatu hautatutakoak{0}
Enrolled teams|Equipos inscritos|Inskribatutako taldeak
Enrolled this season|Inscritos esta temporada|Denboraldi honetan inskribatuta
Enter to send · Shift + Enter for a new line|Intro para enviar · Mayús + Intro para una nueva línea|Enter bidaltzeko · Maius + Enter lerro berri baterako
Equipment|Material|Materiala
Every official result. Every point. Follow the season as it unfolds.|Cada resultado oficial. Cada punto. Sigue la evolución de la temporada.|Emaitza ofizial bakoitza. Puntu bakoitza. Jarraitu denboraldiaren bilakaera.
Every training session takes your game one step further.|Cada entrenamiento te ayuda a mejorar tu juego.|Entrenamendu bakoitzak zure jokoa hobetzen laguntzen dizu.
Exercise|Ejercicio|Ariketa
Exercise #{0}|Ejercicio n.º {0}|Ariketa: {0}
Exercise catalogue|Catálogo de ejercicios|Ariketen katalogoa
Exercise collection|Colección de ejercicios|Ariketa-bilduma
Exercise details|Detalles del ejercicio|Ariketaren xehetasunak
Exercise mode|Modo de ejercicios|Ariketa-modua
Exercise name|Nombre del ejercicio|Ariketaren izena
Exercise photos and videos|Fotos y vídeos del ejercicio|Ariketaren argazkiak eta bideoak
Exercises|Ejercicios|Ariketak
Exercises in order|Ejercicios ordenados|Ariketak ordenan
Exercises shared with the community|Ejercicios compartidos con la comunidad|Komunitatearekin partekatutako ariketak
Existing matches must stay within the season dates. The competition cannot be changed after creation.|Los partidos existentes deben quedar dentro de las fechas de la temporada. No se puede cambiar la competición tras crearla.|Lehendik dauden partidak denboraldiaren daten barruan egon behar dira. Sortu ondoren ezin da lehiaketa aldatu.
Experience basketball|Vive el baloncesto|Bizi saskibaloia
Explore competitions, their seasons and participating teams.|Consulta las competiciones, sus temporadas y los equipos participantes.|Ikusi lehiaketak, haien denboraldiak eta parte hartzen duten taldeak.
Explore team calendars, upcoming fixtures and final scores.|Consulta calendarios, próximos partidos y resultados.|Ikusi taldeen egutegiak, hurrengo partidak eta emaitzak.
FAN DASHBOARD|PANEL DEL AFICIONADO|ZALEAREN PANELA
Filter by category|Filtrar por categoría|Iragazi kategoriaren arabera
Find a friend|Buscar un amigo|Bilatu lagun bat
Find your basketball community, connect and keep in touch.|Encuentra tu comunidad de baloncesto, conecta y mantén el contacto.|Aurkitu zure saskibaloi-komunitatea eta mantendu harremana.
Finished sessions|Sesiones finalizadas|Amaitutako saioak
Follow the fixtures and results of the teams you love.|Sigue los partidos y resultados de tus equipos.|Jarraitu zure taldeen partidak eta emaitzak.
Follow the teams, find the next game and catch up on results.|Sigue a los equipos, encuentra el próximo partido y consulta los resultados.|Jarraitu taldeak, aurkitu hurrengo partida eta ikusi emaitzak.
For example: improve catch-and-shoot three-pointers and transition defence...|Por ejemplo: mejorar los triples tras recepción y la defensa en transición...|Adibidez: hobetu jaso eta jaurtitzeko hirukoak eta trantsizioko defentsa...
Friend requests|Solicitudes de amistad|Lagun-eskaerak
Friendly|Amistoso|Lagunartekoa
Friends|Amigos|Lagunak
Friends navigation|Navegación de amistades|Lagunen nabigazioa
Friends since|Amigos desde|Noiztik lagunak
Friendship|Amistad|Lagun-harremana
Full time|Finalizados|Amaituta
Full training session|Entrenamiento completo|Entrenamendu osoa
GAME DAY|DÍA DE PARTIDO|PARTIDA EGUNA
GP|PJ|JP
Game day|Día de partido|Partida eguna
Games played|Partidos jugados|Jokatutako partidak
Gemini prepares a proposal. You decide what to edit and save.|Gemini prepara una propuesta. Tú decides qué editar y guardar.|Gemini-k proposamena prestatzen du. Zuk erabakitzen duzu zer editatu eta gorde.
Generate|Generar|Sortu
Generate a proposal to review|Generar una propuesta para revisar|Sortu berrikusteko proposamena
Generate proposal|Generar propuesta|Sortu proposamena
Generating...|Generando...|Sortzen...
Generation does not save anything automatically. You can edit names, descriptions, exercises and quantities before accepting.|La generación no guarda nada automáticamente. Puedes editar nombres, descripciones, ejercicios y cantidades antes de aceptar.|Sorkuntzak ez du ezer automatikoki gordetzen. Izenak, deskribapenak, ariketak eta kopuruak edita ditzakezu onartu aurretik.
Get in the game.|Entra en juego.|Sartu jokoan.
Get started|Empezar|Hasi
Go to dashboard|Ir al panel|Joan panelera
Height|Altura|Altuera
Height (cm)|Altura (cm)|Altuera (cm)
Height not set|Altura sin definir|Altuera zehaztu gabe
Hello,|Hola,|Kaixo,
Hide|Ocultar|Ezkutatu
Hide password|Ocultar contraseña|Ezkutatu pasahitza
Home|Inicio|Hasiera
Home score|Puntos del local|Etxekoaren puntuak
Home team|Equipo local|Etxeko taldea
How to perform it|Cómo realizarlo|Nola egin
How to perform the exercise|Cómo realizar el ejercicio|Ariketa nola egin
I already have an account|Ya tengo una cuenta|Kontua badaukat
Inactive account|Cuenta inactiva|Kontu inaktiboa
Inbox|Bandeja de entrada|Sarrera-ontzia
Includes history|Incluye historial|Historia barne
Incoming request|Solicitud recibida|Jasotako eskaera
Individual exercises|Ejercicios individuales|Banakako ariketak
Invitation code|Código de invitación|Gonbidapen-kodea
It will be saved as a private exercise on your account.|Se guardará como ejercicio privado en tu cuenta.|Ariketa pribatu gisa gordeko da zure kontuan.
Jersey number|Dorsal|Dortsal-zenbakia
Join BasketCoach|Únete a BasketCoach|Bat egin BasketCoach-ekin
Join a managed team or check your current membership.|Únete a un equipo gestionado o consulta tu pertenencia actual.|Bat egin kudeatutako talde batekin edo ikusi uneko kidetza.
Join a team|Unirse a un equipo|Bat egin talde batekin
Join a team to see its calendar.|Únete a un equipo para ver su calendario.|Bat egin talde batekin haren egutegia ikusteko.
Join team|Unirse al equipo|Bat egin taldearekin
Joining...|Uniéndote...|Taldearekin bat egiten...
Jump to latest|Ir a los últimos mensajes|Joan azken mezuetara
Keep competitions, season dates and team enrollment organised.|Organiza las competiciones, las fechas de temporada y las inscripciones de equipos.|Antolatu lehiaketak, denboraldiko datak eta taldeen inskripzioak.
Keep match|Mantener partido|Mantendu partida
Keep moving forward|Sigue avanzando|Jarraitu aurrera
Keep the conversation going.|Que siga la conversación.|Jarraitu elkarrizketarekin.
L|D|G
Leave team|Abandonar equipo|Utzi taldea
Leave this team? Your active assignments will be cancelled, but your history will be kept.|¿Abandonar este equipo? Se cancelarán tus asignaciones activas, pero se conservará el historial.|Talde hau utzi? Zure esleipen aktiboak ezeztatuko dira, baina historia gordeko da.
Live data from your exercise catalogue and selected team.|Datos actuales de tu catálogo de ejercicios y del equipo seleccionado.|Zure ariketa-katalogoaren eta hautatutako taldearen uneko datuak.
Live updates are unavailable.|Las actualizaciones en directo no están disponibles.|Zuzeneko eguneratzeak ez daude eskuragarri.
Live updates reconnecting…|Reconectando las actualizaciones en directo…|Zuzeneko eguneratzeak berriz konektatzen…
Load earlier messages|Cargar mensajes anteriores|Kargatu aurreko mezuak
Load more|Cargar más|Kargatu gehiago
Load more conversations|Cargar más conversaciones|Kargatu elkarrizketa gehiago
Load video|Cargar vídeo|Kargatu bideoa
Loading|Cargando|Kargatzen
Loading competitions and seasons...|Cargando competiciones y temporadas...|Lehiaketak eta denboraldiak kargatzen...
Loading competitions...|Cargando competiciones...|Lehiaketak kargatzen...
Loading conversations...|Cargando conversaciones...|Elkarrizketak kargatzen...
Loading fixtures...|Cargando partidos...|Partidak kargatzen...
Loading friend requests...|Cargando solicitudes de amistad...|Lagun-eskaerak kargatzen...
Loading match details...|Cargando detalles del partido...|Partidaren xehetasunak kargatzen...
Loading matches...|Cargando partidos...|Partidak kargatzen...
Loading media...|Cargando archivos multimedia...|Multimedia-fitxategiak kargatzen...
Loading messages...|Cargando mensajes...|Mezuak kargatzen...
Loading notifications...|Cargando notificaciones...|Jakinarazpenak kargatzen...
Loading player profile...|Cargando perfil del jugador...|Jokalariaren profila kargatzen...
Loading public profile...|Cargando perfil público...|Profil publikoa kargatzen...
Loading roster...|Cargando plantilla...|Jokalari-zerrenda kargatzen...
Loading session details...|Cargando detalles de la sesión...|Saioaren xehetasunak kargatzen...
Loading standings...|Cargando clasificación...|Sailkapena kargatzen...
Loading teams...|Cargando equipos...|Taldeak kargatzen...
Loading the calendar...|Cargando calendario...|Egutegia kargatzen...
Loading training session...|Cargando entrenamiento...|Entrenamendua kargatzen...
Loading your dashboard...|Cargando tu panel...|Zure panela kargatzen...
Loading your friends...|Cargando tus amigos...|Zure lagunak kargatzen...
Loading your team...|Cargando tu equipo...|Zure taldea kargatzen...
Log in|Iniciar sesión|Hasi saioa
Log out|Cerrar sesión|Amaitu saioa
Logging in...|Iniciando sesión...|Saioa hasten...
Losses|Derrotas|Galdutakoak
MB|MB|MB
MB · Add an optional comment below|MB · Puedes añadir un comentario debajo|MB · Nahi baduzu, gehitu iruzkina behean
My account|Mi cuenta|Nire kontua
MY SESSIONS|MIS SESIONES|NIRE SAIOAK
My team|Mi equipo|Nire taldea
Made for everyone who lives basketball.|Para quienes viven el baloncesto.|Saskibaloia bizi duten guztientzat.
Main navigation|Navegación principal|Nabigazio nagusia
Make private|Hacer privado|Bihurtu pribatu
Make public|Hacer público|Bihurtu publiko
Manage competition details, season dates and team enrollment.|Gestiona las competiciones, las fechas de temporada y las inscripciones de equipos.|Kudeatu lehiaketak, denboraldiko datak eta taldeen inskripzioak.
Manage competitions|Gestionar competiciones|Kudeatu lehiaketak
Manage my team|Gestionar mi equipo|Kudeatu nire taldea
Manage teams|Gestionar equipos|Kudeatu taldeak
Managed by you|Gestionados por ti|Zuk kudeatutakoak
Manual|Manual|Eskuzkoa
Mark all as read|Marcar todas como leídas|Markatu guztiak irakurrita
Mark as read|Marcar como leída|Markatu irakurrita
Mark notification from {0} as read|Marcar la notificación de {0} como leída|Markatu {0} erabiltzailearen jakinarazpena irakurrita
Match|Partido|Partida
Match #|Partido n.º|Partida:
Match details|Detalles del partido|Partidaren xehetasunak
Match type|Tipo de partido|Partida mota
Matches & calendar|Partidos y calendario|Partidak eta egutegia
Matches & results|Partidos y resultados|Partidak eta emaitzak
Matches in your selection|Partidos de tu selección|Hautatutako partidak
Member since|Miembro desde|Noiztik kidea
Message|Mensaje|Mezua
Message a friend|Enviar mensaje a un amigo|Bidali mezua lagun bati
Message to|Mensaje para|Mezua honentzat:
Message {0}|Enviar mensaje a {0}|Bidali mezua {0} erabiltzaileari
Messages|Mensajes|Mezuak
Messages with {0}|Mensajes con {0}|Mezuak {0} erabiltzailearekin
Messaging is available between friends only|Solo puedes enviar mensajes a tus amigos|Lagunei bakarrik bidal diezazkiekezu mezuak
Min|Min|Min
Minutes|Minutos|Minutuak
Monthly match calendar|Calendario mensual de partidos|Partiden hileko egutegia
Move down|Bajar|Eraman behera
Move exercise down|Bajar ejercicio|Eraman ariketa behera
Move exercise up|Subir ejercicio|Eraman ariketa gora
Move up|Subir|Eraman gora
My exercises|Mis ejercicios|Nire ariketak
My friends|Mis amigos|Nire lagunak
My teams|Mis equipos|Nire taldeak
Name|Nombre|Izena
New|Nuevo|Berria
New and existing|Nuevos y existentes|Berriak eta lehendik daudenak
New competition|Nueva competición|Lehiaketa berria
New conversation|Nueva conversación|Elkarrizketa berria
New exercise|Nuevo ejercicio|Ariketa berria
New exercises are saved privately. Catalogue exercises keep their original details.|Los ejercicios nuevos se guardan como privados. Los del catálogo mantienen sus datos originales.|Ariketa berriak pribatu gisa gordetzen dira. Katalogokoek jatorrizko datuak mantentzen dituzte.
New friendly|Nuevo amistoso|Lagunarteko berria
New manual session|Nueva sesión manual|Eskuzko saio berria
New match|Nuevo partido|Partida berria
New only|Solo nuevos|Berriak bakarrik
New proposal|Nueva propuesta|Proposamen berria
New season|Nueva temporada|Denboraldi berria
Next month|Mes siguiente|Hurrengo hilabetea
Next|Siguiente|Hurrengoa
No competitions are available yet.|Todavía no hay competiciones disponibles.|Oraindik ez dago lehiaketarik eskuragarri.
No competitions yet.|Todavía no hay competiciones.|Oraindik ez dago lehiaketarik.
No conversations found|No se encontraron conversaciones|Ez da elkarrizketarik aurkitu
No description.|Sin descripción.|Deskribapenik ez.
No exercises match your search.|No hay ejercicios que coincidan con tu búsqueda.|Ez dago bilaketarekin bat datorren ariketarik.
No friends match your search.|No hay amigos que coincidan con tu búsqueda.|Ez dago bilaketarekin bat datorren lagunik.
No jersey number|Sin dorsal|Dortsalik gabe
No matches in this selection. Try another month or change your filters.|No hay partidos en esta selección. Prueba otro mes o cambia los filtros.|Ez dago partidarik hautapen honetan. Saiatu beste hilabete batekin edo aldatu iragazkiak.
No new players are available for this session.|No hay nuevos jugadores disponibles para esta sesión.|Ez dago jokalari berririk eskuragarri saio honetarako.
No official fixtures yet.|Todavía no hay partidos oficiales.|Oraindik ez dago partida ofizialik.
No seasons available|No hay temporadas disponibles|Ez dago denboraldirik eskuragarri
No seasons in this selection.|No hay temporadas en esta selección.|Ez dago denboraldirik hautapen honetan.
No sporting details have been shared publicly.|No se han compartido datos deportivos públicos.|Ez da kirol-datu publikorik partekatu.
No team selected|Ningún equipo seleccionado|Ez da talderik hautatu
No teams enrolled yet.|Todavía no hay equipos inscritos.|Oraindik ez dago talde inskribaturik.
No teams have been enrolled in this season.|No hay equipos inscritos en esta temporada.|Ez dago talde inskribaturik denboraldi honetan.
No users match that username. Try a shorter search.|No hay usuarios con ese alias. Prueba una búsqueda más corta.|Ez dago erabiltzaile-izen horrekin bat datorren erabiltzailerik. Saiatu bilaketa laburrago batekin.
Not assigned|Sin asignar|Esleitu gabe
Not confirmed|Sin confirmar|Berretsi gabe
Not evaluated|Sin evaluar|Ebaluatu gabe
Not evaluated yet.|Todavía sin evaluar.|Oraindik ebaluatu gabe.
Not set|Sin definir|Zehaztu gabe
Notifications|Notificaciones|Jakinarazpenak
Notifications, {0} unread|Notificaciones, {0} sin leer|Jakinarazpenak, {0} irakurri gabe
ONE SHARED PASSION|UNA PASIÓN COMPARTIDA|PASIO PARTEKATUA
Overview|Resumen|Laburpena
Official|Oficial|Ofiziala
Official fixtures require an existing competition and a season in which both teams are enrolled. Match type and creator cannot be changed after creation.|Los partidos oficiales requieren una competición y una temporada con ambos equipos inscritos. El tipo y el creador no pueden modificarse tras la creación.|Partida ofizialek lehiaketa eta bi taldeak inskribatuta dauden denboraldia behar dituzte. Sortu ondoren ezin dira mota eta sortzailea aldatu.
Official matches only|Solo partidos oficiales|Partida ofizialak soilik
Offline. Saved notifications remain available.|Sin conexión. Las notificaciones guardadas siguen disponibles.|Konexiorik gabe. Gordetako jakinarazpenak eskuragarri daude.
One shared court to train better, grow together and see every play from a new angle.|Una cancha compartida para entrenar mejor, crecer juntos y ver cada jugada desde otra perspectiva.|Kantxa partekatua, hobeto entrenatzeko, elkarrekin hazteko eta jokaldiak beste ikuspegi batetik ikusteko.
Only friends can send each other messages.|Solo los amigos pueden enviarse mensajes.|Lagunek bakarrik bidal diezazkiokete mezuak elkarri.
Only your email is remembered. Your session ends when you close this tab.|Solo se recuerda tu correo. La sesión termina al cerrar esta pestaña.|Zure helbide elektronikoa bakarrik gogoratzen da. Saioa fitxa hau ixtean amaitzen da.
Open a team to explore its roster and manage player profiles.|Abre un equipo para ver su plantilla y gestionar los perfiles de los jugadores.|Ireki talde bat jokalari-zerrenda ikusteko eta jokalarien profilak kudeatzeko.
Open account menu for {0}|Abrir menú de la cuenta de {0}|Ireki {0} erabiltzailearen kontu-menua
Open attached image|Abrir imagen adjunta|Ireki erantsitako irudia
Open category|Categoría abierta|Kategoria irekia
Open public profile for {0}|Abrir perfil público de {0}|Ireki {0} erabiltzailearen profil publikoa
Open team and roster|Abrir equipo y plantilla|Ireki taldea eta jokalari-zerrenda
Open the calendar|Abrir calendario|Ireki egutegia
Opening your conversation...|Abriendo tu conversación...|Zure elkarrizketa irekitzen...
Opening...|Abriendo...|Irekitzen...
Optional for exercises|Opcional para ejercicios|Aukerakoa ariketetarako
Organise competitions, enroll teams and manage the game calendar.|Organiza competiciones, inscribe equipos y gestiona el calendario de partidos.|Antolatu lehiaketak, inskribatu taldeak eta kudeatu partiden egutegia.
Organise exercises and assignments|Organizar ejercicios y asignaciones|Antolatu ariketak eta esleipenak
PA|PC|KP
PF|PF|AP
Planning|Planificación|Plangintza
PLAYER DASHBOARD|PANEL DEL JUGADOR|JOKALARIAREN PANELA
Player profile|Perfil del jugador|Jokalariaren profila
PNG, JPEG, WebP or GIF, up to 5 MB.|PNG, JPEG, WebP o GIF, hasta 5 MB.|PNG, JPEG, WebP edo GIF, gehienez 5 MB.
Page|Página|Orria
Password|Contraseña|Pasahitza
Paste the code here|Pega el código aquí|Itsatsi kodea hemen
Pending|Pendiente|Zain
Pending or in progress|Pendientes o en curso|Zain edo abian
Photos and videos|Fotos y vídeos|Argazkiak eta bideoak
Photos or videos (optional)|Fotos o vídeos (opcional)|Argazkiak edo bideoak (aukerakoa)
Pick a friend to start your first conversation.|Elige un amigo para iniciar tu primera conversación.|Aukeratu lagun bat lehen elkarrizketa hasteko.
Plan a session|Planificar una sesión|Planifikatu saio bat
Plan from a fresh perspective|Planifica desde otra perspectiva|Planifikatu beste ikuspegi batetik
Plan the next tip-off. Keep every fixture and result in one place.|Prepara el próximo salto inicial. Reúne los partidos y resultados en un solo lugar.|Prestatu hurrengo partida. Bildu partida eta emaitza guztiak leku bakarrean.
Players|Jugadores|Jokalariak
Point difference|Diferencia de puntos|Puntu-aldea
Points against|Puntos en contra|Kontrako puntuak
Points for|Puntos a favor|Aldeko puntuak
Pos|Pos|Pos
Position|Posición|Posizioa
Previous month|Mes anterior|Aurreko hilabetea
Private|Privado|Pribatua
Private chat|Chat privado|Txat pribatua
Private conversation|Conversación privada|Elkarrizketa pribatua
Private conversations|Conversaciones privadas|Elkarrizketa pribatuak
Profile photo|Foto de perfil|Profileko argazkia
Provisional order:|Orden provisional:|Behin-behineko ordena:
Public|Público|Publikoa
Public catalogue|Catálogo público|Katalogo publikoa
Public profile|Perfil público|Profil publikoa
Public sporting details|Datos deportivos públicos|Kirol-datu publikoak
Public username|Alias público|Erabiltzaile-izen publikoa
Quick access|Accesos rápidos|Sarbide azkarrak
ROSTER MANAGEMENT|GESTIÓN DE PLANTILLA|JOKALARI-ZERRENDAREN KUDEAKETA
Recalculate standings|Recalcular clasificación|Birkalkulatu sailkapena
Recalculating...|Recalculando...|Birkalkulatzen...
Received|Recibidas|Jasotakoak
Recent sessions|Sesiones recientes|Azken saioak
Reconnect|Reconectar|Konektatu berriz
Record result|Registrar resultado|Erregistratu emaitza
Recorded score (excluded)|Marcador registrado (excluido)|Erregistratutako emaitza (baztertua)
Recording a result finishes the match. You can correct it later. Official results update the season standings automatically.|Registrar el resultado finaliza el partido. Puedes corregirlo después. Los resultados oficiales actualizan la clasificación automáticamente.|Emaitza erregistratzean partida amaitzen da. Gero zuzendu dezakezu. Emaitza ofizialek denboraldiko sailkapena automatikoki eguneratzen dute.
Refresh|Actualizar|Eguneratu
Refresh conversations and messages|Actualizar conversaciones y mensajes|Eguneratu elkarrizketak eta mezuak
Refresh friends|Actualizar amigos|Eguneratu lagunak
Refreshing...|Actualizando...|Eguneratzen...
Reject|Rechazar|Baztertu
Reject friend request from {0}|Rechazar solicitud de amistad de {0}|Baztertu {0} erabiltzailearen lagun-eskaera
Remember me|Recordarme|Gogoratu ni
Remove|Quitar|Kendu
Remove attachment|Quitar adjunto|Kendu eranskina
Remove exercise|Quitar ejercicio|Kendu ariketa
Remove friend|Eliminar amistad|Kendu laguna
Remove from team|Expulsar del equipo|Kendu taldetik
Remove photo|Eliminar foto|Kendu argazkia
Remove {0} from friends|Eliminar a {0} de tus amigos|Kendu {0} lagunetatik
Remove {0} from this season? Enrollment with matches or standings must be kept.|¿Retirar a {0} de esta temporada? Deben conservarse las inscripciones con partidos o historial de clasificación.|Kendu {0} denboraldi honetatik? Partidak edo sailkapen-historia dituzten inskripzioak gorde behar dira.
Removing...|Eliminando...|Kentzen...
Repetitions|Repeticiones|Errepikapenak
Reps|Rep.|Errep.
Request answered. Open the profile to see your current connection.|Solicitud respondida. Abre el perfil para ver vuestra relación actual.|Eskaerari erantzun zaio. Ireki profila uneko harremana ikusteko.
Request direction|Dirección de la solicitud|Eskaeraren noranzkoa
Request pending|Solicitud pendiente|Eskaera zain
Requests|Solicitudes|Eskaerak
Results recorded|Resultados registrados|Erregistratutako emaitzak
Retry|Reintentar|Saiatu berriz
Review the proposal|Revisar la propuesta|Berrikusi proposamena
Review your assignments and mark the exercises you have completed.|Consulta tus asignaciones y marca los ejercicios completados.|Berrikusi zure esleipenak eta markatu osatutako ariketak.
Role|Rol|Rola
Roster member|Miembro de la plantilla|Jokalari-zerrendako kidea
Save changes|Guardar cambios|Gorde aldaketak
Save competition|Guardar competición|Gorde lehiaketa
Save match|Guardar partido|Gorde partida
Save new exercises|Guardar ejercicios nuevos|Gorde ariketa berriak
Save profile|Guardar perfil|Gorde profila
Save season|Guardar temporada|Gorde denboraldia
Save session|Guardar sesión|Gorde saioa
Save training session|Guardar entrenamiento|Gorde entrenamendua
Save username|Guardar alias|Gorde erabiltzaile-izena
Saved|Guardado|Gordeta
Saving...|Guardando...|Gordetzen...
Say hello to|Saluda a|Agurtu
Schedule official fixtures and friendlies, record results or cancel scheduled matches.|Programa partidos oficiales y amistosos, registra resultados o cancela partidos.|Programatu partida ofizialak eta lagunartekoak, erregistratu emaitzak edo ezeztatu partidak.
Scheduled fixtures|Partidos programados|Programatutako partidak
Search|Buscar|Bilatu
Search by name|Buscar por nombre|Bilatu izenez
Search by username|Buscar por alias|Bilatu erabiltzaile-izenez
Search by username to find people. Only accounts with a public username appear here.|Busca personas por su alias. Aquí solo aparecen cuentas con un alias público.|Bilatu pertsonak erabiltzaile-izenaren bidez. Izen publikoa duten kontuak soilik agertzen dira hemen.
Search conversations|Buscar conversaciones|Bilatu elkarrizketak
Searching for public profiles...|Buscando perfiles públicos...|Profil publikoak bilatzen...
Searching...|Buscando...|Bilatzen...
Season name|Nombre de la temporada|Denboraldiaren izena
Season standings. Select a team to view its official fixtures and results.|Clasificación de la temporada. Selecciona un equipo para ver sus partidos oficiales y resultados.|Denboraldiko sailkapena. Hautatu talde bat haren partida ofizialak eta emaitzak ikusteko.
Seasons|Temporadas|Denboraldiak
Select a chat attachment|Seleccionar un archivo adjunto|Hautatu txateko eranskina
Select a competition with a season that includes both chosen teams. Enroll teams under Competitions first.|Selecciona una competición con una temporada que incluya ambos equipos. Inscríbelos primero en Competiciones.|Hautatu bi taldeak dituen denboraldi bat duen lehiaketa. Inskribatu taldeak Lehiaketak atalean lehenik.
Select a conversation|Selecciona una conversación|Hautatu elkarrizketa bat
Select a friend to view their public profile.|Selecciona un amigo para ver su perfil público.|Hautatu lagun bat haren profil publikoa ikusteko.
Select specific players|Seleccionar jugadores concretos|Hautatu jokalari zehatzak
Select teams|Seleccionar equipos|Hautatu taldeak
Selected attachment preview|Vista previa del archivo adjunto|Hautatutako eranskinaren aurrebista
Send|Enviar|Bidali
Send a friend request to {0}|Enviar solicitud de amistad a {0}|Bidali lagun-eskaera {0} erabiltzaileari
Send message|Enviar mensaje|Bidali mezua
Sending...|Enviando...|Bidaltzen...
Sent|Enviadas|Bidalitakoak
Session photos and videos|Fotos y vídeos de la sesión|Saioaren argazkiak eta bideoak
Sessions to complete|Sesiones por completar|Osatu beharreko saioak
Set my username|Definir mi alias|Ezarri nire erabiltzaile-izena
Sets|Series|Serieak
Share this code with players so they can join your team.|Comparte este código con los jugadores para que se unan a tu equipo.|Partekatu kode hau jokalariekin zure taldearekin bat egin dezaten.
Show|Mostrar|Erakutsi
Show answered requests|Mostrar solicitudes respondidas|Erakutsi erantzundako eskaerak
Show password|Mostrar contraseña|Erakutsi pasahitza
Sporting details|Datos deportivos|Kirol-datuak
Sporting objective|Objetivo deportivo|Kirol-helburua
Sports hall or court|Pabellón o cancha|Kiroldegia edo kantxa
Standings|Clasificación|Sailkapena
Start date|Fecha de inicio|Hasiera-data
Start the conversation|Inicia la conversación|Hasi elkarrizketa
Status|Estado|Egoera
Strengths|Fortalezas|Indarguneak
THE LEAGUE|LA COMPETICIÓN|LEHIAKETA
THE SEASON SO FAR|ASÍ VA LA TEMPORADA|DENBORALDIA ORAIN ARTE
Talk basketball, plan your next practice or simply catch up with a friend.|Habla de baloncesto, prepara el próximo entrenamiento o ponte al día con un amigo.|Hitz egin saskibaloiaz, prestatu hurrengo entrenamendua edo hitz egin lagun batekin.
Team|Equipo|Taldea
Team #{0}|Equipo n.º {0}|Taldea: {0}
Team ID|ID del equipo|Taldearen IDa
Team progress ·|Progreso del equipo ·|Taldearen aurrerapena ·
Team roster|Plantilla del equipo|Taldeko jokalari-zerrenda
Team sessions|Sesiones del equipo|Taldearen saioak
Teams|Equipos|Taldeak
Teams linked to matches or standings cannot be removed. Existing history is kept.|No se pueden retirar equipos con partidos o historial de clasificación. Se conserva el historial existente.|Partidak edo sailkapen-historia dituzten taldeak ezin dira kendu. Historia gordetzen da.
The coach of a managed team can give you an invitation code.|El entrenador de un equipo gestionado puede darte un código de invitación.|Kudeatutako talde baten entrenatzaileak gonbidapen-kodea eman diezazuke.
The platform|La plataforma|Plataforma
The player will leave this team and active training assignments will be cancelled. Their account, profile and training history will be kept.|El jugador dejará el equipo y se cancelarán sus asignaciones activas. Se conservarán su cuenta, perfil e historial de entrenamiento.|Jokalariak taldea utziko du eta esleipen aktiboak ezeztatuko dira. Kontua, profila eta entrenamendu-historia gordeko dira.
The roster is empty. Players can join using the invitation code.|La plantilla está vacía. Los jugadores pueden unirse con el código de invitación.|Jokalari-zerrenda hutsik dago. Jokalariek gonbidapen-kodearekin bat egin dezakete.
There are no results on this page. Go back to the previous page.|No hay resultados en esta página. Vuelve a la anterior.|Ez dago emaitzarik orri honetan. Itzuli aurreko orrira.
There is room for everyone|Hay sitio para todos|Guztiontzako lekua dago
There is room for your passion beyond the court.|Tu pasión también tiene sitio fuera de la cancha.|Zure pasioak kantxatik kanpo ere badu lekua.
These standings are incomplete until an administrator corrects or cancels the invalid matches.|La clasificación está incompleta hasta que un administrador corrija o cancele los partidos inválidos.|Sailkapena osatu gabe dago administratzaile batek baliogabeko partidak zuzendu edo ezeztatu arte.
This assignment is cancelled. Your earlier progress is kept, but can no longer be changed.|Esta asignación está cancelada. Se conserva el progreso anterior, pero ya no se puede modificar.|Esleipen hau ezeztatuta dago. Aurreko aurrerapena gordetzen da, baina ezin da aldatu.
This competition has no seasons yet.|Esta competición todavía no tiene temporadas.|Lehiaketa honek ez du denboraldirik oraindik.
This conversation link is invalid. Choose a conversation from your inbox.|El enlace a esta conversación no es válido. Elige una de tu bandeja de entrada.|Elkarrizketaren esteka baliogabea da. Hautatu bat sarrera-ontzian.
This exercise and its photos or videos are available to other users in the public catalogue.|Este ejercicio y sus archivos están disponibles para otros usuarios en el catálogo público.|Ariketa hau eta haren argazkiak edo bideoak beste erabiltzaileentzat eskuragarri daude katalogo publikoan.
This exercise is private. You can use it in your sessions and share it with assigned players.|Este ejercicio es privado. Puedes usarlo en tus sesiones y compartirlo con los jugadores asignados.|Ariketa hau pribatua da. Zure saioetan erabil dezakezu eta esleitutako jokalariekin partekatu.
This match will stay in the calendar as cancelled. Its result will no longer count in the standings. Recorded scores are kept. You cannot undo this action.|El partido seguirá en el calendario como cancelado y no contará en la clasificación. Se conserva el marcador. No puedes deshacer esta acción.|Partida egutegian ezeztatuta geratuko da eta ez da sailkapenean kontuan hartuko. Emaitza gordeko da. Ezin duzu ekintza hau desegin.
This month|Este mes|Hilabete honetan
This session has no assignments yet.|Esta sesión todavía no tiene asignaciones.|Saio honek ez du esleipenik oraindik.
This team has no players.|Este equipo no tiene jugadores.|Talde honek ez du jokalaririk.
This team has no training sessions yet.|Este equipo todavía no tiene entrenamientos.|Talde honek ez du entrenamendurik oraindik.
This team has no training sessions yet. Create one from the Training page.|Este equipo todavía no tiene entrenamientos. Crea uno desde Entrenamientos.|Talde honek ez du entrenamendurik oraindik. Sortu bat Entrenamenduak atalean.
This user has not set a public username yet.|Este usuario todavía no tiene un alias público.|Erabiltzaile honek ez du erabiltzaile-izen publikorik ezarri oraindik.
Times are shown in your local timezone. Select a match to see all details.|Las horas se muestran en tu zona horaria. Selecciona un partido para ver los detalles.|Orduak zure ordu-eremuan erakusten dira. Hautatu partida bat xehetasunak ikusteko.
Title|Título|Izenburua
To be confirmed|Por confirmar|Berresteko
Today|Hoy|Gaur
Total duration (min)|Duración total (min)|Guztizko iraupena (min)
Training|Entrenamientos|Entrenamenduak
Training sessions|Sesiones de entrenamiento|Entrenamendu-saioak
Try again|Reintentar|Saiatu berriz
Try another username or load more conversations.|Prueba otro alias o carga más conversaciones.|Saiatu beste erabiltzaile-izen batekin edo kargatu elkarrizketa gehiago.
Unavailable|No disponible|Ez dago eskuragarri
Uncategorised|Sin categoría|Kategoriarik gabe
Up to 5 files at once. Images: 8 MB; videos: 80 MB.|Hasta 5 archivos a la vez. Imágenes: 8 MB; vídeos: 80 MB.|Gehienez 5 fitxategi batera. Irudiak: 8 MB; bideoak: 80 MB.
Update your sporting details. Your coach manages your jersey number and evaluations.|Actualiza tus datos deportivos. Tu entrenador gestiona el dorsal y las evaluaciones.|Eguneratu zure kirol-datuak. Entrenatzaileak zure dortsala eta ebaluazioak kudeatzen ditu.
Updating...|Actualizando...|Eguneratzen...
Uploading...|Subiendo...|Kargatzen...
Username|Alias|Erabiltzaile-izena
Username (optional)|Alias (opcional)|Erabiltzaile-izena (aukerakoa)
Username not set|Alias sin definir|Erabiltzaile-izena zehaztu gabe
Valid official results|Resultados oficiales válidos|Baliozko emaitza ofizialak
Venue|Lugar|Lekua
Venue (optional)|Lugar (opcional)|Lekua (aukerakoa)
Venue to be confirmed|Lugar por confirmar|Lekua berresteko
View all|Ver todos|Ikusi guztiak
View catalogue|Ver catálogo|Ikusi katalogoa
View details|Ver detalles|Ikusi xehetasunak
View requests|Ver solicitudes|Ikusi eskaerak
View season standings|Ver clasificación de la temporada|Ikusi denboraldiko sailkapena
View seasons|Ver temporadas|Ikusi denboraldiak
View teams|Ver equipos|Ikusi taldeak
View training|Ver entrenamientos|Ikusi entrenamenduak
View {0} fixtures|Ver partidos de {0}|Ikusi {0} taldearen partidak
W|V|I
WELCOME BACK|TE DAMOS LA BIENVENIDA|ONGI ETORRI BERRIZ
Weaknesses|Debilidades|Ahulguneak
Weight|Peso|Pisua
Weight (kg)|Peso (kg)|Pisua (kg)
Weight not set|Peso sin definir|Pisua zehaztu gabe
Welcome to the team|Bienvenido al equipo|Ongi etorri taldera
Welcome, {0}.|Bienvenido, {0}.|Ongi etorri, {0}.
What do you want to work on?|¿Qué quieres trabajar?|Zer landu nahi duzu?
What is your role?|¿Cuál es tu rol?|Zein da zure rola?
Wins|Victorias|Irabazitakoak
Write a message...|Escribe un mensaje...|Idatzi mezu bat...
YOUR GAME STARTS HERE|TU PARTIDO EMPIEZA AQUÍ|ZURE PARTIDA HEMEN HASTEN DA
YOUR PROGRESS|TU PROGRESO|ZURE AURRERAPENA
Your space|Tu espacio|Zure gunea
YOUR STORY STARTS HERE|TU HISTORIA EMPIEZA AQUÍ|ZURE HISTORIA HEMEN HASTEN DA
You|Tú|Zu
You can only belong to one team at a time. Leave your current team before joining another.|Solo puedes pertenecer a un equipo. Abandona el actual antes de unirte a otro.|Talde bakarreko kidea izan zaitezke. Utzi unekoa beste batekin bat egin aurretik.
You can only message current friends. Your conversation history is still available.|Solo puedes escribir a tus amigos actuales. El historial de la conversación sigue disponible.|Uneko lagunei bakarrik idatz diezaiekezu. Elkarrizketaren historia eskuragarri dago oraindik.
You can review the sporting objective in the proposal, but the exercise model does not yet have a field to store it.|Puedes revisar el objetivo deportivo en la propuesta, pero todavía no hay un campo para guardarlo en el ejercicio.|Kirol-helburua proposamenean berrikus dezakezu, baina ariketaren ereduak ez du oraindik hura gordetzeko eremurik.
You do not belong to a team right now. Ask a coach for an invitation code to join.|Ahora mismo no perteneces a ningún equipo. Pide un código de invitación a un entrenador.|Une honetan ez zara talde bateko kidea. Eskatu gonbidapen-kodea entrenatzaile bati.
You do not manage any teams yet. Create your first team to get started.|Todavía no gestionas equipos. Crea tu primer equipo para empezar.|Oraindik ez duzu talderik kudeatzen. Sortu lehen taldea hasteko.
You have no active sessions right now. Your history is available under Training.|Ahora mismo no tienes sesiones activas. Puedes consultar el historial en Entrenamientos.|Une honetan ez duzu saio aktiborik. Historia Entrenamenduak atalean dago.
You have no assigned training sessions yet. They will appear here when your coach assigns one.|Todavía no tienes entrenamientos asignados. Aparecerán aquí cuando tu entrenador los asigne.|Oraindik ez duzu entrenamendu esleiturik. Entrenatzaileak esleitzean agertuko dira hemen.
You have no friends yet. Find people by their username or accept a request to start connecting.|Todavía no tienes amigos. Busca personas por su alias o acepta una solicitud para empezar.|Oraindik ez duzu lagunik. Bilatu pertsonak erabiltzaile-izenaren bidez edo onartu eskaera bat hasteko.
You have no pending {0} requests.|No tienes solicitudes {0} pendientes.|Ez duzu {0} eskaerarik zain.
You have no {0} requests yet.|Todavía no tienes solicitudes {0}.|Oraindik ez duzu {0} eskaerarik.
You have removed all exercises. Generate a new proposal.|Has quitado todos los ejercicios. Genera una propuesta nueva.|Ariketa guztiak kendu dituzu. Sortu proposamen berri bat.
You manage the jersey number and evaluations. Players update their own personal and sporting details.|Tú gestionas el dorsal y las evaluaciones. Los jugadores actualizan sus datos personales y deportivos.|Zuk dortsala eta ebaluazioak kudeatzen dituzu. Jokalariek beren datu pertsonalak eta kirol-datuak eguneratzen dituzte.
You're all caught up. New activity will appear here.|Ya estás al día. La nueva actividad aparecerá aquí.|Eguneratuta zaude. Jarduera berria hemen agertuko da.
You:|Tú:|Zu:
Your account|Tu cuenta|Zure kontua
Your account information, verified by BasketCoach.|Información de tu cuenta, verificada por BasketCoach.|Zure kontuaren informazioa, BasketCoach-ek egiaztatua.
Your details|Tus datos|Zure datuak
Your name|Tu nombre|Zure izena
Your next conversation starts with a connection.|Tu próxima conversación empieza con una amistad.|Zure hurrengo elkarrizketa lagun-harreman batekin hasten da.
Your next move starts here. Log in to your BasketCoach space.|Tu próxima jugada empieza aquí. Accede a tu espacio en BasketCoach.|Zure hurrengo jokaldia hemen hasten da. Hasi saioa BasketCoach-eko zure gunean.
Your password|Tu contraseña|Zure pasahitza
Your place on the court|Tu sitio en la cancha|Zure lekua kantxan
Your player details|Tus datos como jugador|Zure jokalari-datuak
Your player profile|Tu perfil deportivo|Zure jokalari-profila
Your profile and assignments, updated from BasketCoach.|Tu perfil y tus asignaciones, actualizados desde BasketCoach.|Zure profila eta esleipenak, BasketCoach-etik eguneratuta.
Your progress|Tu progreso|Zure aurrerapena
Your public identity is @{0}.|Tu identidad pública es @{0}.|Zure nortasun publikoa @{0} da.
Your real name remains in your private account details.|Tu nombre real se mantiene en los datos privados de tu cuenta.|Zure benetako izena kontuaren datu pribatuetan gordetzen da.
Your season at a glance|Tu temporada de un vistazo|Zure denboraldia begirada batean
Your team, your sessions and your next decisions, all in one place.|Tu equipo, tus sesiones y tus próximas decisiones, en un solo lugar.|Zure taldea, zure saioak eta hurrengo erabakiak, dena leku berean.
Your teams|Tus equipos|Zure taldeak
Your team’s fixtures, game days and final scores.|Los partidos, las jornadas y los resultados de tu equipo.|Zure taldearen partidak, jardunaldiak eta emaitzak.
Your upcoming sessions|Tus próximas sesiones|Zure hurrengo saioak
assignments|asignaciones|esleipen
e.g. 185|p. ej., 185|adib. 185
e.g. 60|p. ej., 60|adib. 60
e.g. 78.5|p. ej., 78.5|adib. 78.5
e.g. @coach_23|p. ej., @entrenador_23|adib. @entrenatzailea_23
e.g. Basketballs|p. ej., balones|adib. baloiak
e.g. Deusto Basketball|p. ej., Deusto Baloncesto|adib. Deusto Saskibaloia
e.g. Intermediate|p. ej., intermedio|adib. ertaina
e.g. Pull-up jump shot|p. ej., tiro tras bote|adib. bote osteko jaurtiketa
e.g. Senior|p. ej., sénior|adib. seniorra
e.g. coach_23|p. ej., entrenador_23|adib. entrenatzailea_23
e.g. player_23|p. ej., jugador_23|adib. jokalaria_23
exercises|ejercicios|ariketa
exercises completed|ejercicios completados|ariketa osatuta
exercises ·|ejercicios ·|ariketa ·
for @|para @|honentzat: @
from the inside.|desde dentro.|barrutik.
from your friends?|de tus amigos?|zure lagunetatik?
historical result(s) excluded.|resultados históricos excluidos.|emaitza historiko baztertuta.
image|imagen|irudia
message|mensaje|mezua
messages|mensajes|mezu
min|min|min
min ·|min ·|min ·
name@example.com|nombre@ejemplo.com|izena@adibidea.com
new|nuevo|berria
not set|sin definir|zehaztu gabe
of|de|guztira
on this court.|en esta cancha.|kantxa honetan.
players|jugadores|jokalari
profile|perfil|profila
reps|rep.|errep.
results|resultados|emaitza
sets|series|serie
teams|equipos|talde
teams enrolled|equipos inscritos|talde inskribatuta
unread|sin leer|irakurri gabe
user {0}|usuario {0}|{0} erabiltzailea
video|vídeo|bideoa
vs|contra|aurka
{0} : {1} (excluded)|{0} : {1} (excluido)|{0} : {1} (baztertua)
{0} cm|{0} cm|{0} cm
{0} kg|{0} kg|{0} kg
{0} private exercises of yours|{0} ejercicios privados tuyos|zure {0} ariketa pribatu
{0} results|{0} resultados|{0} emaitza
{0} unread messages|{0} mensajes sin leer|{0} mezu irakurri gabe
{0} unread {1}|{0} {1} sin leer|{0} {1} irakurri gabe
{0} vs {1}|{0} contra {1}|{0} — {1}
{0} — official fixtures|{0} — partidos oficiales|{0} — partida ofizialak
{0}'s profile|Perfil de {0}|{0} erabiltzailearen profila
{0}–{1} of {2} results|{0}–{1} de {2} resultados|{0}–{1}, guztira {2} emaitza
· All dates in the season|· Todas las fechas de la temporada|· Denboraldiko data guztiak
· Jersey|· Dorsal|· Dortsala
Back to|Volver a|Itzuli honetara:
Previous|Anterior|Aurrekoa
Language|Idioma|Hizkuntza
BasketCoach · Your game starts here|BasketCoach · Tu partido empieza aquí|BasketCoach · Zure partida hemen hasten da
BasketCoach: your space for basketball on and off the court.|BasketCoach: tu espacio para el baloncesto dentro y fuera de la cancha.|BasketCoach: saskibaloirako zure gunea, kantxa barruan eta kanpoan.
User #{0}|Usuario n.º {0}|{0}. erabiltzailea
Yesterday|Ayer|Atzo
{0} sent you a friend request.|{0} te ha enviado una solicitud de amistad.|{0} erabiltzaileak lagun-eskaera bidali dizu.
{0} accepted your friend request.|{0} ha aceptado tu solicitud de amistad.|{0} erabiltzaileak zure lagun-eskaera onartu du.
{0} sent you a photo.|{0} te ha enviado una foto.|{0} erabiltzaileak argazki bat bidali dizu.
{0} sent you a video.|{0} te ha enviado un vídeo.|{0} erabiltzaileak bideo bat bidali dizu.
{0} sent you a message.|{0} te ha enviado un mensaje.|{0} erabiltzaileak mezu bat bidali dizu.
Admin|Administrador|Administratzailea
Coach|Entrenador|Entrenatzailea
Player|Jugador|Jokalaria
Fan|Aficionado|Zalea
Accepted|Aceptada|Onartuta
Rejected|Rechazada|Baztertuta
Connecting|Conectando|Konektatzen
Connected|Conectado|Konektatuta
Reconnecting|Reconectando|Berriz konektatzen
Offline|Sin conexión|Konexiorik gabe
Scheduled|Programado|Programatuta
Finished|Finalizado|Amaituta
Cancelled|Cancelado|Ezeztatuta
In progress|En curso|Abian
Shooting|Tiro|Jaurtiketa
Defence|Defensa|Defentsa
Defense|Defensa|Defentsa
Physical training|Preparación física|Prestakuntza fisikoa
Ball handling|Manejo de balón|Baloiaren kontrola
Passing|Pase|Pasea
Rebounding|Rebote|Errebotea
Tactics|Táctica|Taktika
Point guard|Base|Antolatzailea
Shooting guard|Escolta|Eskolta
Small forward|Alero|Hegalekoa
Power forward|Ala-pívot|Hegal-pibota
Centre|Pívot|Pibota
Mon|lun|al.
Tue|mar|ar.
Wed|mié|az.
Thu|jue|og.
Fri|vie|or.
Sat|sáb|lr.
Sun|dom|ig.
For coaches|Para entrenadores|Entrenatzaileentzat
For players|Para jugadores|Jokalarientzat
For fans|Para aficionados|Zaleentzat
A clear view of your team and every training session.|Una visión clara de tu equipo y de cada entrenamiento.|Zure taldearen eta entrenamendu bakoitzaren ikuspegi argia.
Your own space to track your progress on the court.|Tu propio espacio para seguir tu progreso en la cancha.|Kantxako aurrerapena jarraitzeko zure gunea.
Stay closer to the game, the team and every matchday.|Más cerca del juego, del equipo y de cada jornada.|Jokotik, taldetik eta jardunaldi bakoitzetik hurbilago.
I lead the team|Dirijo el equipo|Taldea gidatzen dut
I play the game|Juego al baloncesto|Saskibaloian jokatzen dut
I follow every play|Sigo cada jugada|Jokaldi bakoitza jarraitzen dut
Photo|Foto|Argazkia
Video|Vídeo|Bideoa
Chat is disconnected. Reconnect and retry.|El chat está desconectado. Reconecta y vuelve a intentarlo.|Txata deskonektatuta dago. Konektatu berriz eta saiatu berriro.
Check the form fields and try again.|Revisa los campos del formulario y vuelve a intentarlo.|Berrikusi formularioko eremuak eta saiatu berriz.
Choose a JPEG, PNG, WebP image or an MP4 or WebM video.|Elige una imagen JPEG, PNG o WebP, o un vídeo MP4 o WebM.|Aukeratu JPEG, PNG edo WebP irudi bat, edo MP4 edo WebM bideo bat.
Choose a team and describe what you want to work on.|Elige un equipo y describe qué quieres trabajar.|Aukeratu talde bat eta azaldu zer landu nahi duzun.
Choose another user from your friends list.|Elige otro usuario de tu lista de amigos.|Aukeratu beste erabiltzaile bat lagunen zerrendan.
Choose at least one team that you coach.|Elige al menos un equipo que entrenes.|Aukeratu entrenatzen duzun talde bat gutxienez.
Competition deleted.|Competición eliminada.|Lehiaketa ezabatu da.
Competition saved.|Competición guardada.|Lehiaketa gorde da.
Confirmation not received. Retry to check whether this message was saved.|No se ha recibido confirmación. Reintenta para comprobar si se guardó el mensaje.|Ez da berrespenik jaso. Saiatu berriz mezua gorde den egiaztatzeko.
Confirmation not received. Retry using the same message.|No se ha recibido confirmación. Reintenta con el mismo mensaje.|Ez da berrespenik jaso. Saiatu berriz mezu berarekin.
Connection lost. Reconnecting to chat...|Conexión perdida. Reconectando al chat...|Konexioa galdu da. Txatera berriz konektatzen...
Could not connect to BasketCoach. Check that the API Gateway is running.|No se pudo conectar con BasketCoach. Comprueba que el API Gateway esté arrancado.|Ezin izan da BasketCoach-ekin konektatu. Egiaztatu API Gateway martxan dagoela.
Could not contact the AI service.|No se pudo contactar con el servicio de IA.|Ezin izan da AA zerbitzuarekin konektatu.
Could not create your account.|No se pudo crear tu cuenta.|Ezin izan da zure kontua sortu.
Could not log in.|No se pudo iniciar sesión.|Ezin izan da saioa hasi.
Could not verify your session.|No se pudo verificar tu sesión.|Ezin izan da zure saioa egiaztatu.
Empty files are not allowed.|No se permiten archivos vacíos.|Ez dira fitxategi hutsak onartzen.
Enter 1–24 letters, numbers or underscores. You can search part of a username.|Introduce entre 1 y 24 letras, números o guiones bajos. Puedes buscar parte de un alias.|Idatzi 1–24 letra, zenbaki edo azpimarra. Erabiltzaile-izenaren zati bat bilatu dezakezu.
Enter a team name.|Introduce el nombre del equipo.|Idatzi taldearen izena.
Enter a title, date and at least one exercise.|Introduce título, fecha y al menos un ejercicio.|Idatzi izenburua, data eta gutxienez ariketa bat.
Enter a valid email address.|Introduce un correo electrónico válido.|Idatzi baliozko helbide elektronikoa.
Enter the desired training duration.|Introduce la duración deseada del entrenamiento.|Idatzi entrenamendurako nahi duzun iraupena.
Enter the exercise name and description.|Introduce el nombre y la descripción del ejercicio.|Idatzi ariketaren izena eta deskribapena.
Enter your email and password.|Introduce tu correo y contraseña.|Idatzi zure helbide elektronikoa eta pasahitza.
Exercise created, but its media could not be uploaded: {0}|Ejercicio creado, pero no se pudieron subir sus archivos: {0}|Ariketa sortu da, baina ezin izan dira fitxategiak kargatu: {0}
Exercise is private again. Existing training sessions keep their exercise references.|El ejercicio vuelve a ser privado. Los entrenamientos existentes conservan sus referencias.|Ariketa pribatua da berriro. Lehendik dauden entrenamenduek erreferentziak mantentzen dituzte.
Exercise marked as completed.|Ejercicio marcado como completado.|Ariketa osatuta markatu da.
Exercise marked as incomplete.|Ejercicio marcado como no completado.|Ariketa osatu gabe markatu da.
Exercise published. Other users can now find it in the catalogue.|Ejercicio publicado. Otros usuarios ya pueden encontrarlo en el catálogo.|Ariketa argitaratu da. Beste erabiltzaileek katalogoan aurki dezakete.
Finished basketball matches cannot end in a draw.|Los partidos de baloncesto finalizados no pueden acabar en empate.|Amaitutako saskibaloi-partidak ezin dira berdinketan amaitu.
Friend removed.|Amistad eliminada.|Laguna kendu da.
Friend request accepted.|Solicitud de amistad aceptada.|Lagun-eskaera onartu da.
Friend request rejected.|Solicitud de amistad rechazada.|Lagun-eskaera baztertu da.
Friend request sent.|Solicitud de amistad enviada.|Lagun-eskaera bidali da.
Generation is unavailable with the current AI project configuration. Contact the administrator.|La generación no está disponible con la configuración actual de IA. Contacta con el administrador.|Sorkuntza ez dago eskuragarri AA proiektuaren uneko konfigurazioarekin. Jarri harremanetan administratzailearekin.
Incorrect email or password.|Correo o contraseña incorrectos.|Helbide elektronikoa edo pasahitza okerra da.
Internal authentication with the AI service failed.|Ha fallado la autenticación interna con el servicio de IA.|AA zerbitzuaren barne-autentifikazioak huts egin du.
Invalid invitation code.|Código de invitación inválido.|Gonbidapen-kodea baliogabea da.
Invalid request. Check the information you entered.|Solicitud inválida. Revisa los datos introducidos.|Eskaera baliogabea da. Berrikusi sartutako datuak.
Log in to continue.|Inicia sesión para continuar.|Hasi saioa jarraitzeko.
Manual training session created.|Entrenamiento manual creado.|Eskuzko entrenamendua sortu da.
Match cancelled.|Partido cancelado.|Partida ezeztatu da.
Match created.|Partido creado.|Partida sortu da.
Match updated.|Partido actualizado.|Partida eguneratu da.
No catalogue exercises are available for this coach.|No hay ejercicios de catálogo disponibles para este entrenador.|Ez dago katalogoko ariketarik eskuragarri entrenatzaile honentzat.
Only manual training sessions can be edited or deleted.|Solo se pueden editar o eliminar entrenamientos manuales.|Eskuzko entrenamenduak soilik editatu edo ezaba daitezke.
Player profile updated.|Perfil del jugador actualizado.|Jokalariaren profila eguneratu da.
Private exercise created. You can now use it in manual training sessions.|Ejercicio privado creado. Ya puedes usarlo en entrenamientos manuales.|Ariketa pribatua sortu da. Eskuzko entrenamenduetan erabil dezakezu.
Profile photo removed.|Foto de perfil eliminada.|Profileko argazkia kendu da.
Profile photo updated.|Foto de perfil actualizada.|Profileko argazkia eguneratu da.
Proposal generated. Review and edit it before saving.|Propuesta generada. Revísala y edítala antes de guardar.|Proposamena sortu da. Berrikusi eta editatu gorde aurretik.
Result recorded.|Resultado registrado.|Emaitza erregistratu da.
Search using 1–24 letters, numbers or underscores.|Busca con 1–24 letras, números o guiones bajos.|Bilatu 1–24 letra, zenbaki edo azpimarra erabiliz.
Season saved.|Temporada guardada.|Denboraldia gorde da.
Session saved, but its media could not be uploaded: {0}|Sesión guardada, pero no se pudieron subir sus archivos: {0}|Saioa gorde da, baina ezin izan dira fitxategiak kargatu: {0}
Standings rebuilt from official results.|Clasificación recalculada a partir de los resultados oficiales.|Sailkapena emaitza ofizialetatik birkalkulatu da.
Team created. Share its invitation code with your players.|Equipo creado. Comparte el código de invitación con tus jugadores.|Taldea sortu da. Partekatu gonbidapen-kodea zure jokalariekin.
That email is already registered. Try logging in.|Ese correo ya está registrado. Prueba a iniciar sesión.|Helbide elektroniko hori erregistratuta dago. Saiatu saioa hasten.
That jersey number is already assigned to another player.|Ese dorsal ya está asignado a otro jugador.|Dortsal hori beste jokalari bati esleituta dago.
That jersey number is already taken on this team.|Ese dorsal ya está ocupado en este equipo.|Dortsal hori hartuta dago talde honetan.
That username is already taken. Choose another one.|Ese alias ya está ocupado. Elige otro.|Erabiltzaile-izen hori hartuta dago. Aukeratu beste bat.
The AI provider rejected the request. Ask the administrator to check the AI service diagnostics.|El proveedor de IA rechazó la solicitud. Pide al administrador que revise el diagnóstico del servicio.|AA hornitzaileak eskaera baztertu du. Eskatu administratzaileari zerbitzuaren diagnostikoa berrikusteko.
The AI service API key or model access is not configured correctly.|La clave o el acceso al modelo de IA no están bien configurados.|AA zerbitzuaren gakoa edo eredurako sarbidea ez dago ondo konfiguratuta.
The AI service took too long to respond.|El servicio de IA ha tardado demasiado en responder.|AA zerbitzuak gehiegi behar izan du erantzuteko.
The chat connection timed out.|Se agotó el tiempo de conexión del chat.|Txataren konexio-denbora agortu da.
The chat service did not confirm this upload.|El chat no ha confirmado la subida.|Txatak ez du karga berretsi.
The chat service returned an invalid event.|El chat devolvió un evento inválido.|Txatak gertaera baliogabea itzuli du.
The chat service returned an invalid response.|El chat devolvió una respuesta inválida.|Txatak erantzun baliogabea itzuli du.
The chat service returned an invalid ticket.|El chat devolvió un ticket inválido.|Txatak txartel baliogabea itzuli du.
The chat session does not match your account.|La sesión del chat no corresponde a tu cuenta.|Txateko saioa ez dator bat zure kontuarekin.
The operation could not be completed.|No se pudo completar la operación.|Ezin izan da eragiketa osatu.
The request could not be completed. Please try again.|No se pudo completar la solicitud. Vuelve a intentarlo.|Ezin izan da eskaera osatu. Saiatu berriz.
The requested item was not found.|No se encontró el elemento solicitado.|Ez da eskatutako elementua aurkitu.
The selected file is too large.|El archivo seleccionado es demasiado grande.|Hautatutako fitxategia handiegia da.
The server returned an invalid response.|El servidor devolvió una respuesta inválida.|Zerbitzariak erantzun baliogabea itzuli du.
The service is unavailable or not configured.|El servicio no está disponible o no está configurado.|Zerbitzua ez dago eskuragarri edo ez dago konfiguratuta.
The service took too long to respond.|El servicio ha tardado demasiado en responder.|Zerbitzuak gehiegi behar izan du erantzuteko.
The start date must not follow the end date.|La fecha de inicio no puede ser posterior a la de fin.|Hasiera-data ezin da amaiera-dataren ondorengoa izan.
This action conflicts with existing data.|Esta acción entra en conflicto con los datos existentes.|Ekintza hau lehendik dauden datuekin gatazkan dago.
This assignment belongs to a previous team.|Esta asignación pertenece a un equipo anterior.|Esleipen hau aurreko talde batekoa da.
This assignment is cancelled and its progress cannot be changed.|Esta asignación está cancelada y su progreso no se puede modificar.|Esleipen hau ezeztatuta dago eta ezin da haren aurrerapena aldatu.
This player does not belong to this team.|Este jugador no pertenece a este equipo.|Jokalari hau ez da talde honetakoa.
This training session already has assignments.|Este entrenamiento ya tiene asignaciones.|Entrenamendu honek esleipenak ditu dagoeneko.
This training session already has recorded progress.|Este entrenamiento ya tiene progreso registrado.|Entrenamendu honek aurrerapena erregistratuta dauka dagoeneko.
Training session "{0}" saved with {1} exercises.|Entrenamiento «{0}» guardado con {1} ejercicios.|«{0}» entrenamendua gorde da, {1} ariketarekin.
Training session assigned to the selected players.|Entrenamiento asignado a los jugadores seleccionados.|Entrenamendua hautatutako jokalariei esleitu zaie.
Training session deleted.|Entrenamiento eliminado.|Entrenamendua ezabatu da.
Training session updated.|Entrenamiento actualizado.|Entrenamendua eguneratu da.
Use 3–24 letters, numbers or underscores for your username.|Usa entre 3 y 24 letras, números o guiones bajos para tu alias.|Erabili 3–24 letra, zenbaki edo azpimarra zure erabiltzaile-izenerako.
Use 3–24 letters, numbers or underscores. Your username is saved in lowercase.|Usa entre 3 y 24 letras, números o guiones bajos. Tu alias se guarda en minúsculas.|Erabili 3–24 letra, zenbaki edo azpimarra. Erabiltzaile-izena letra xehez gordetzen da.
Wait for your profile to load and enter the invitation code.|Espera a que se cargue tu perfil e introduce el código de invitación.|Itxaron zure profila kargatu arte eta idatzi gonbidapen-kodea.
You already belong to a team.|Ya perteneces a un equipo.|Talde bateko kidea zara dagoeneko.
You are not the coach of this team.|No eres el entrenador de este equipo.|Ez zara talde honen entrenatzailea.
You are offline. Reconnecting when your connection returns.|No tienes conexión. Se reconectará cuando vuelva.|Ez duzu konexiorik. Itzultzen denean berriz konektatuko da.
You do not currently belong to a team.|Actualmente no perteneces a ningún equipo.|Une honetan ez zara talde bateko kidea.
You do not have permission to do this.|No tienes permiso para realizar esta acción.|Ez duzu ekintza hau egiteko baimenik.
You have joined {0}.|Te has unido a {0}.|{0} taldearekin bat egin duzu.
You have left the team. Your history remains under Training.|Has abandonado el equipo. Tu historial sigue en Entrenamientos.|Taldea utzi duzu. Zure historia Entrenamenduak atalean dago oraindik.
Your account cannot access BasketCoach right now.|Tu cuenta no puede acceder a BasketCoach en este momento.|Zure kontuak ezin du une honetan BasketCoach-era sartu.
Your account is inactive.|Tu cuenta está inactiva.|Zure kontua ez dago aktibo.
Your browser could not play this video. Try a different file or codec.|Tu navegador no pudo reproducir este vídeo. Prueba otro archivo o códec.|Zure nabigatzaileak ezin izan du bideoa erreproduzitu. Saiatu beste fitxategi edo kodek batekin.
Your name must be between 1 and 100 characters.|Tu nombre debe tener entre 1 y 100 caracteres.|Zure izenak 1 eta 100 karaktere artean izan behar ditu.
Your password must contain at least 6 characters.|Tu contraseña debe tener al menos 6 caracteres.|Zure pasahitzak gutxienez 6 karaktere izan behar ditu.
Your public username has been updated.|Tu alias público se ha actualizado.|Zure erabiltzaile-izen publikoa eguneratu da.
Your session has expired. Log in again.|Tu sesión ha caducado. Inicia sesión de nuevo.|Zure saioa iraungi da. Hasi saioa berriz.
{0} is no longer on this team.|{0} ya no pertenece a este equipo.|{0} ez da talde honetako kidea jada.
New private exercises saved: {0}. They are available for manual sessions.|Ejercicios privados nuevos guardados: {0}. Ya están disponibles para sesiones manuales.|Gordetako ariketa pribatu berriak: {0}. Eskuzko saioetarako eskuragarri daude.
This {0} exceeds the {1} MB limit.|Este archivo ({0}) supera el límite de {1} MB.|Fitxategi honek ({0}) {1} MB-ko muga gainditzen du.
Administrator access required|Se requiere acceso de administrador|Administratzaile-sarbidea behar da
Competition not found|Competición no encontrada|Ez da lehiaketa aurkitu
Competition data conflicts with existing records|Los datos de la competición entran en conflicto con registros existentes|Lehiaketaren datuak lehendik dauden erregistroekin gatazkan daude
A competition with seasons cannot be deleted|No se puede eliminar una competición con temporadas|Ezin da denboraldiak dituen lehiaketa ezabatu
Season start date must not follow its end date|La fecha de inicio no puede ser posterior a la de fin|Hasiera-data ezin da amaiera-dataren ondorengoa izan
Season dates would exclude an existing match|Las fechas de la temporada dejarían fuera un partido existente|Denboraldiko datek lehendik dagoen partida bat kanpoan utziko lukete
One or more teams were not found|No se encontraron uno o más equipos|Ez da talde bat edo gehiago aurkitu
One or more teams are already enrolled|Uno o más equipos ya están inscritos|Talde bat edo gehiago dagoeneko inskribatuta daude
Team enrollment not found|Inscripción del equipo no encontrada|Ez da taldearen inskripzioa aurkitu
An enrollment with matches or standings cannot be removed|No se puede retirar una inscripción con partidos o historial de clasificación|Ezin da partidak edo sailkapen-historia dituen inskripzioa kendu
Only administrators and coaches can manage matches|Solo los administradores y entrenadores pueden gestionar partidos|Administratzaileek eta entrenatzaileek soilik kudea ditzakete partidak
You cannot manage this match|No puedes gestionar este partido|Ezin duzu partida hau kudeatu
Only administrators can create official matches|Solo los administradores pueden crear partidos oficiales|Administratzaileek soilik sor ditzakete partida ofizialak
Official matches require a season|Los partidos oficiales requieren una temporada|Partida ofizialek denboraldi bat behar dute
Friendly matches must not have a season|Los amistosos no deben tener una temporada asociada|Lagunarteko partidek ezin dute denboraldirik lotuta izan
Match not found|Partido no encontrado|Ez da partida aurkitu
Season not found|Temporada no encontrada|Ez da denboraldia aurkitu
Team not found|Equipo no encontrado|Ez da taldea aurkitu
Only coaches can manage matches|Solo los entrenadores pueden gestionar partidos|Entrenatzaileek soilik kudea ditzakete partidak
You must coach a participating team to manage this match|Debes entrenar a uno de los equipos para gestionar este partido|Parte hartzen duen talde bat entrenatu behar duzu partida hau kudeatzeko
Only scheduled matches can be changed|Solo se pueden modificar partidos programados|Programatutako partidak soilik alda daitezke
Season dates are invalid|Las fechas de la temporada no son válidas|Denboraldiko datak baliogabeak dira
Match date must fall within the season (UTC)|La fecha del partido debe estar dentro de la temporada (UTC)|Partidaren datak denboraldiaren barruan egon behar du (UTC)
Both teams must participate in the selected season|Ambos equipos deben participar en la temporada seleccionada|Bi taldeek hautatutako denboraldian parte hartu behar dute
Match data conflicts with existing records|Los datos del partido entran en conflicto con registros existentes|Partidaren datuak lehendik dauden erregistroekin gatazkan daude
The match has already been finished or cancelled; refresh the calendar|El partido ya ha finalizado o está cancelado; actualiza el calendario|Partida amaituta edo ezeztatuta dago; eguneratu egutegia
One or both teams were not found|No se encontró uno de los equipos o ninguno de ellos|Ez da taldeetako bat edo biak aurkitu
Calendar boundaries must include a timezone|Los límites del calendario deben incluir la zona horaria|Egutegiaren mugek ordu-eremua izan behar dute
date_from must precede date_to|La fecha inicial debe ser anterior a la final|Hasierako datak amaierakoa baino lehenagokoa izan behar du
Standings conflict with existing records; refresh and retry|La clasificación entra en conflicto con registros existentes; actualiza y reintenta|Sailkapena lehendik dauden erregistroekin gatazkan dago; eguneratu eta saiatu berriz
Season totals exceed the standings storage limit|Los totales de la temporada superan el límite de almacenamiento de la clasificación|Denboraldiko guztizkoek sailkapenaren biltegiratze-muga gainditzen dute
The match changed concurrently; refresh and retry|El partido se ha modificado simultáneamente; actualiza y reintenta|Partida aldi berean aldatu da; eguneratu eta saiatu berriz
Name cannot be empty|El nombre no puede estar vacío|Izena ezin da hutsik egon
Email already registered|El correo ya está registrado|Helbide elektronikoa erregistratuta dago
Invalid email|Correo electrónico inválido|Helbide elektroniko baliogabea
You are already friends|Ya sois amigos|Dagoeneko lagunak zarete
A friend request is already pending|Ya hay una solicitud de amistad pendiente|Lagun-eskaera bat dago zain dagoeneko
This user already sent you a request; accept or reject the received request|Este usuario ya te envió una solicitud; acepta o rechaza la recibida|Erabiltzaile honek eskaera bidali dizu dagoeneko; onartu edo baztertu jasotakoa
This friend request has already been answered|Esta solicitud ya ha sido respondida|Lagun-eskaera honi erantzun zaio dagoeneko
This friendship already exists|Esta amistad ya existe|Lagun-harreman hau badago dagoeneko
Only the recipient can respond to this request|Solo el destinatario puede responder a esta solicitud|Hartzaileak soilik erantzun diezaioke eskaera honi
Friend request not found|Solicitud de amistad no encontrada|Ez da lagun-eskaera aurkitu
Friendship not found|Amistad no encontrada|Ez da lagun-harremana aurkitu
User not found|Usuario no encontrado|Ez da erabiltzailea aurkitu
Search usernames using letters, numbers and underscores|Busca alias con letras, números y guiones bajos|Bilatu erabiltzaile-izenak letrak, zenbakiak eta azpimarrak erabiliz
A team cannot play against itself|Un equipo no puede jugar contra sí mismo|Talde batek ezin du bere buruaren aurka jokatu
Both teams must be enrolled in the season|Ambos equipos deben estar inscritos en la temporada|Bi taldeek denboraldian inskribatuta egon behar dute
Both scores must be nonnegative integers|Los dos marcadores deben ser enteros no negativos|Bi emaitzek zenbaki oso ez-negatiboak izan behar dute
Wins, point difference, points for (descending); team ID (ascending) for exact ties.|Victorias, diferencia de puntos y puntos a favor (de mayor a menor); ID de equipo ascendente en empates exactos.|Irabazitakoak, puntu-aldea eta aldeko puntuak (handienetik txikienera); taldeen IDa goranzko ordenan, berdinketa zehatzetan.
Remove {0} from your friends?|¿Eliminar a {0} de tus amigos?|{0} zure lagunetatik kendu?
Invalid conversation ID|ID de conversación inválido|Elkarrizketaren IDa baliogabea da
Could not load the conversation|No se pudo cargar la conversación|Ezin izan da elkarrizketa kargatu
Conversation not found|Conversación no encontrada|Ez da elkarrizketa aurkitu
You do not belong to this conversation|No perteneces a esta conversación|Ez zara elkarrizketa honetako kidea
Invalid history cursor|Paginación del historial inválida|Historiaren orrikatzea baliogabea da
Message was not acknowledged by storage|No se ha confirmado el almacenamiento del mensaje|Ez da mezua gorde dela berretsi
This client message ID was already used for different content|Ese identificador de mensaje ya se usó para otro contenido|Mezuaren identifikatzaile hori beste eduki baterako erabili da
A private conversation needs another user|Una conversación privada requiere otro usuario|Elkarrizketa pribatuak beste erabiltzaile bat behar du
The selected file exceeds the upload limit|El archivo seleccionado supera el límite de subida|Hautatutako fitxategiak karga-muga gainditzen du
The file content is not a supported image or video|El contenido del archivo no es una imagen o un vídeo admitido|Fitxategiaren edukia ez da onartutako irudia edo bideoa
Use JPEG, PNG, WebP, MP4 or WebM files|Usa archivos JPEG, PNG, WebP, MP4 o WebM|Erabili JPEG, PNG, WebP, MP4 edo WebM fitxategiak
The file content does not match its declared format|El contenido del archivo no coincide con su formato declarado|Fitxategiaren edukia ez dator bat adierazitako formatuarekin
The image exceeds the configured size limit|La imagen supera el límite de tamaño configurado|Irudiak konfiguratutako tamaina-muga gainditzen du
The video exceeds the configured size limit|El vídeo supera el límite de tamaño configurado|Bideoak konfiguratutako tamaina-muga gainditzen du
Requested range is not available|El intervalo solicitado no está disponible|Eskatutako tartea ez dago eskuragarri
Upload the file using multipart/form-data|Sube el archivo mediante multipart/form-data|Kargatu fitxategia multipart/form-data erabiliz
Upload exactly one file in the file field|Selecciona exactamente un archivo|Hautatu fitxategi bat zehazki
Invalid multipart fields|Los campos de la subida no son válidos|Kargatzeko eremuak baliogabeak dira
Provide a file, a valid client_message_id and an optional comment of at most 4000 characters|Adjunta un archivo con un identificador válido y un comentario opcional de hasta 4000 caracteres|Erantsi fitxategia baliozko identifikatzailearekin eta gehienez 4000 karaktereko aukerako iruzkinarekin
Invalid session identity|La identidad de la sesión no es válida|Saioaren identitatea baliogabea da
The upload was interrupted|La subida se ha interrumpido|Karga eten egin da
Media not found|Archivo multimedia no encontrado|Ez da multimedia-fitxategia aurkitu
Media is unavailable|Archivo multimedia no disponible|Multimedia-fitxategia ez dago eskuragarri
A Bearer token is required|Se requiere iniciar sesión|Saioa hasi behar da
Invalid or expired token|Sesión inválida o caducada|Saioa baliogabea da edo iraungi da
Access denied by sportsService|El servicio deportivo ha denegado el acceso|Kirol-zerbitzuak sarbidea ukatu du
Authentication service unavailable|Servicio de autenticación no disponible|Autentifikazio-zerbitzua ez dago eskuragarri
Authentication service timed out|Se agotó el tiempo de autenticación|Autentifikazio-denbora agortu da
Invalid authentication service response|Respuesta de autenticación inválida|Autentifikazio-erantzuna baliogabea da
Could not contact the authentication service|No se pudo contactar con el servicio de autenticación|Ezin izan da autentifikazio-zerbitzuarekin konektatu
This account is inactive|Esta cuenta está inactiva|Kontu hau ez dago aktibo
Invalid public profile response|Respuesta de perfil público inválida|Profil publikoaren erantzuna baliogabea da
You can only chat with current friends|Solo puedes chatear con tus amigos actuales|Uneko lagunekin bakarrik hitz egin dezakezu txatean
Too many outstanding WebSocket tickets|Demasiados intentos de conexión pendientes|Konexio-saiakera gehiegi daude zain
Invalid or expired WebSocket ticket|Credencial de chat inválida o caducada|Txateko egiaztagiria baliogabea da edo iraungi da
Notification not found|Notificación no encontrada|Ez da jakinarazpena aurkitu
`

export const messages: Record<string, readonly [string, string]> = Object.fromEntries(
  rows.trim().split('\n').map(row => {
    const [source, es, eus, extra] = row.split('|')
    if (!source || !es || !eus || extra !== undefined) throw new Error(`Invalid translation: ${source}`)
    return [source, [es, eus] as const]
  }),
)
