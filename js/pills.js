// Pillole di cybersecurity: categoria ~ titolo ~ spiegazione ~ comando (facoltativo).
// Conoscenza di base, non notizie. L'identificativo nasce dal titolo: cambiarlo azzera il "Lo so".
export const PCAT = { def: 'Definizioni', cmd: 'Comandi', net: 'Porte e protocolli', att: 'Attacchi', dif: 'Difese' };
const P = `def ~ Triade CIA ~ I tre obiettivi della sicurezza: riservatezza (legge solo chi può), integrità (nessuno altera i dati di nascosto), disponibilità (il servizio risponde quando serve).
def ~ Vulnerabilità, minaccia, rischio ~ La vulnerabilità è il punto debole, la minaccia è ciò che può sfruttarlo, il rischio combina la probabilità che accada e il danno che farebbe.
def ~ Exploit e payload ~ L’exploit è il codice che sfrutta una vulnerabilità. Il payload è ciò che viene eseguito dopo, per esempio una shell.
def ~ CVE ~ Codice univoco di una vulnerabilità nota, nella forma CVE-anno-numero. Per esempio CVE-2021-44228 è Log4Shell.
def ~ CVSS ~ Punteggio di gravità da 0 a 10. Da 9.0 in su è critica. Misura la gravità tecnica, non il rischio per la tua rete.
def ~ CWE ~ Catalogo dei tipi di errore, non dei singoli casi. CWE-79 è il cross-site scripting, CWE-89 la SQL injection.
def ~ Zero-day ~ Vulnerabilità sfruttata o nota prima che il produttore abbia una correzione: i giorni avuti per rimediare sono zero.
def ~ Hash ~ Impronta di lunghezza fissa di un dato. Non si torna indietro all’originale e basta cambiare un bit per ottenere un’impronta diversa. Non è cifratura: non c’è una chiave.
def ~ Salt ~ Valore casuale aggiunto a ogni password prima dell’hash. Due utenti con la stessa password hanno così hash diversi e le tabelle precalcolate non servono più.
def ~ Cifratura simmetrica e asimmetrica ~ Simmetrica: una sola chiave per cifrare e decifrare, veloce (AES). Asimmetrica: chiave pubblica e privata, più lenta (RSA, curve ellittiche). TLS usa la seconda per accordarsi e la prima per i dati.
def ~ Codifica non è cifratura ~ Base64 cambia solo il modo di scrivere i dati: chiunque può leggerli. Se vedi un segreto in Base64, consideralo in chiaro.
def ~ Firma digitale ~ Si firma con la chiave privata e si verifica con quella pubblica. Dimostra chi ha firmato e che il contenuto non è cambiato, ma non lo nasconde.
def ~ Forward secrecy ~ Ogni sessione usa chiavi temporanee. Chi ruba domani la chiave privata del server non può decifrare il traffico registrato ieri.
def ~ Autenticazione e autorizzazione ~ La prima risponde a “chi sei?”, la seconda a “che cosa puoi fare?”. In HTTP, 401 riguarda la prima e 403 la seconda.
def ~ IoC e IoA ~ L’indicatore di compromissione è una traccia lasciata (hash, IP, dominio). L’indicatore di attacco descrive un comportamento in corso, ed è più difficile da cambiare per chi attacca.
def ~ MITRE ATT&CK ~ Catalogo pubblico dei comportamenti reali degli attaccanti. Le tattiche sono il perché, le tecniche il come: T1566, per esempio, è il phishing.
def ~ SIEM, EDR, SOAR ~ Il SIEM raccoglie e mette in relazione i log, l’EDR controlla e blocca sui dispositivi, il SOAR automatizza la risposta.
def ~ IDS e IPS ~ L’IDS rileva e avvisa. L’IPS sta in mezzo al traffico e può anche bloccarlo.
def ~ Honeypot ~ Sistema esca che non ha utenti veri. Qualsiasi contatto è sospetto, quindi dà pochi falsi allarmi e mostra come si muove chi attacca.
def ~ Movimento laterale ~ Lo spostamento da un sistema compromesso agli altri della stessa rete, di solito con credenziali rubate.
def ~ Red, blue e purple team ~ Il red team simula l’attacco, il blue team difende, il purple team li fa lavorare insieme per migliorare il rilevamento.
def ~ Falso positivo e falso negativo ~ Il falso positivo è un allarme senza attacco. Il falso negativo è un attacco senza allarme, ed è quello che fa più danni.
def ~ RTO e RPO ~ RTO: in quanto tempo devi ripartire. RPO: quanti dati puoi permetterti di perdere, misurati in tempo dall’ultimo backup.
def ~ SBOM ~ Elenco dei componenti contenuti in un software. Quando esce una nuova CVE, ti dice subito se quel componente ce l’hai.
def ~ NIS2 ~ Direttiva europea sulla sicurezza delle reti. In Italia è recepita dal D.Lgs. 138/2024 e l’autorità competente è l’ACN.
cmd ~ Quali porte sono in ascolto (Linux) ~ -t TCP, -u UDP, -l in ascolto, -n numeri, -p processo. Con sudo vedi anche i processi degli altri utenti. ~ sudo ss -tulpn
cmd ~ Quali porte sono in ascolto (Windows) ~ L’ultima colonna è il PID: cercalo poi in Gestione attività. ~ netstat -ano | findstr LISTENING
cmd ~ Scansione dei servizi con Nmap ~ -sV riconosce le versioni, -sC lancia gli script predefiniti. Solo su sistemi tuoi o con autorizzazione scritta. ~ nmap -sV -sC 192.168.1.10
cmd ~ Tutte le porte TCP con Nmap ~ Senza opzioni Nmap prova solo le 1000 porte più comuni. Con -p- le prova tutte e 65535. Solo su sistemi autorizzati. ~ nmap -p- 192.168.1.10
cmd ~ Chi c’è nella rete ~ Scopre gli host attivi senza scansionare le porte. Solo sulla tua rete. ~ nmap -sn 192.168.1.0/24
cmd ~ Catturare traffico con tcpdump ~ -i sceglie l’interfaccia, -nn evita di tradurre nomi e porte, -w salva un file da aprire in Wireshark. ~ sudo tcpdump -i eth0 -nn port 53 -w dns.pcap
cmd ~ Filtri di Wireshark ~ Filtro di visualizzazione: mostra solo le richieste HTTP verso quell’indirizzo. ~ http.request && ip.dst == 192.168.1.10
cmd ~ Interrogare il DNS ~ +short mostra solo la risposta. Cambia MX con A, AAAA, TXT o NS per gli altri record. ~ dig +short MX example.com
cmd ~ Seguire la risoluzione DNS ~ Parte dai server radice e mostra ogni passaggio: utile per capire dove si rompe. ~ dig +trace example.com
cmd ~ Vedere le intestazioni HTTP ~ Chiede solo le intestazioni. Cerca Strict-Transport-Security e Content-Security-Policy. ~ curl -I https://example.com
cmd ~ Leggere un certificato TLS ~ Mostra intestatario, emittente e date di validità del certificato di un sito. ~ openssl s_client -connect example.com:443 -servername example.com </dev/null | openssl x509 -noout -subject -issuer -dates
cmd ~ Verificare un file scaricato ~ Confronta il risultato con l’hash pubblicato sul sito ufficiale. ~ sha256sum file.iso
cmd ~ Verificare un file scaricato (Windows) ~ In PowerShell. SHA256 è l’algoritmo predefinito. ~ Get-FileHash .\\file.iso
cmd ~ Accessi SSH falliti ~ Su Debian e Ubuntu con rsyslog. Tanti tentativi dallo stesso IP indicano un brute force. ~ sudo grep "Failed password" /var/log/auth.log
cmd ~ Log di un servizio con systemd ~ -u filtra il servizio (ssh su Debian e Ubuntu, sshd altrove), --since il periodo. ~ journalctl -u ssh --since "1 hour ago"
cmd ~ Chi è entrato nel sistema ~ last elenca gli accessi riusciti. lastb quelli falliti e richiede i privilegi di root. ~ last -a | head
cmd ~ File SUID ~ Girano con i permessi del proprietario, spesso root. Uno fuori posto può far diventare root chiunque. ~ find / -perm -4000 -type f 2>/dev/null
cmd ~ Che cosa posso fare con sudo ~ Elenca i comandi consentiti al tuo utente. È anche il primo controllo in ogni prova di privilege escalation. ~ sudo -l
cmd ~ Permessi in Linux ~ 4 lettura, 2 scrittura, 1 esecuzione, nell’ordine proprietario, gruppo, altri. 600 vuol dire che legge e scrive solo il proprietario. ~ chmod 600 ~/.ssh/id_ed25519
cmd ~ Creare una chiave SSH ~ Ed25519 è moderna e corta. Metti una passphrase: protegge la chiave se ti rubano il file. ~ ssh-keygen -t ed25519
cmd ~ Tunnel SSH locale ~ La porta 8080 del tuo PC arriva alla porta 80 vista dal server. Utile per raggiungere un pannello non esposto. ~ ssh -L 8080:localhost:80 utente@server
cmd ~ Quale processo usa una porta ~ Qui la 443. Senza sudo vedi solo i tuoi processi. ~ sudo lsof -i :443
cmd ~ Testo dentro un binario ~ Primo sguardo a un file sospetto senza eseguirlo: spesso compaiono URL e percorsi. ~ strings -n 8 file.bin | less
cmd ~ Che tipo di file è davvero ~ Guarda il contenuto, non l’estensione: smaschera un .pdf che in realtà è un eseguibile. ~ file documento.pdf
cmd ~ Accessi falliti su Windows ~ 4625 è l’accesso fallito, 4624 quello riuscito. PowerShell come amministratore. ~ Get-WinEvent -FilterHashtable @{LogName='Security';Id=4625} -MaxEvents 20
cmd ~ Firewall semplice su Ubuntu ~ Consenti SSH prima di attivarlo, altrimenti su un server remoto resti chiuso fuori. ~ sudo ufw allow OpenSSH && sudo ufw enable
cmd ~ Segreti finiti in Git ~ Cerca una parola in tutta la storia. Se trovi una chiave, revocala: cancellarla da un commit nuovo non basta. ~ git log -p --all -S "password"
net ~ Porta 22, SSH ~ Accesso remoto cifrato su TCP. Va protetta con chiavi al posto delle password.
net ~ Porta 53, DNS ~ Traduce i nomi in indirizzi. Usa UDP, e TCP per risposte grandi e trasferimenti di zona.
net ~ Porte 80 e 443 ~ HTTP in chiaro e HTTPS cifrato con TLS. HTTP/3 usa la 443 su UDP, con QUIC.
net ~ Porta 445, SMB ~ Condivisione di file di Windows. Non va mai esposta su Internet: è la porta sfruttata da WannaCry nel 2017.
net ~ Porta 3389, RDP ~ Desktop remoto di Windows. Esposta su Internet è uno degli ingressi preferiti dei ransomware: mettila dietro una VPN.
net ~ Porte della posta ~ 25 tra server, 587 per l’invio con STARTTLS, 465 per l’invio con TLS da subito, 993 per IMAP cifrato.
net ~ Porte 389 e 636, LDAP ~ La directory aziendale, come Active Directory. La 389 parte in chiaro, la 636 è cifrata con TLS.
net ~ Porta 88, Kerberos ~ Autenticazione a biglietti di Active Directory. Vederla aperta con 389 e 445 fa pensare a un domain controller.
net ~ Porte dei database ~ 3306 MySQL, 5432 PostgreSQL, 1433 SQL Server, 27017 MongoDB, 6379 Redis. Nessuna dovrebbe essere raggiungibile da Internet.
net ~ Telnet e FTP ~ Porte 23 e 21. Mandano le credenziali in chiaro: usa SSH e SFTP.
net ~ Three-way handshake ~ Una connessione TCP si apre con SYN, SYN-ACK, ACK. UDP non ha apertura: spedisce e basta.
net ~ Aperta, chiusa, filtrata ~ Porta aperta: risponde SYN-ACK. Chiusa: risponde RST. Filtrata: nessuna risposta, di solito c’è un firewall.
net ~ Indirizzi privati ~ 10.0.0.0/8, 172.16.0.0/12 e 192.168.0.0/16. Non viaggiano su Internet e passano dal NAT.
net ~ Leggere una /24 ~ I primi 24 bit sono la rete, restano 8 bit: 256 indirizzi, 254 utilizzabili. Ogni bit in più dimezza la rete.
net ~ ARP ~ Associa un indirizzo IP a un indirizzo MAC nella rete locale. Non verifica chi risponde, e per questo si può falsificare.
net ~ SPF, DKIM, DMARC ~ SPF elenca chi può spedire per un dominio, DKIM firma il messaggio, DMARC dice che cosa fare se i controlli falliscono.
net ~ TLS 1.2 e 1.3 ~ Sono le versioni da usare. SSL, TLS 1.0 e 1.1 sono superati. La 1.3 è più veloce e offre sempre forward secrecy con i certificati.
att ~ Phishing e spear phishing ~ Il phishing è di massa, lo spear phishing è costruito su una persona. Controlla sempre il dominio vero, non il nome mostrato.
att ~ SQL injection ~ Un dato dell’utente finisce dentro la query e ne cambia il significato. Si evita con query parametrizzate, non filtrando gli apici. ~ ' OR '1'='1
att ~ Cross-site scripting (XSS) ~ Lo script di chi attacca gira nel browser della vittima con i permessi del sito. Si evita con l’escape dell’output e una Content-Security-Policy.
att ~ CSRF ~ Un altro sito fa partire una richiesta con la tua sessione aperta. Si evita con token anti-CSRF e cookie SameSite.
att ~ SSRF ~ Il server viene convinto a fare richieste al posto di chi attacca, spesso verso la rete interna o i metadati del cloud.
att ~ IDOR ~ Cambi un numero nell’indirizzo e vedi i dati di un altro. Manca il controllo dei permessi sul singolo oggetto.
att ~ Path traversal ~ Con sequenze come queste si esce dalla cartella prevista e si leggono altri file. ~ ../../../../etc/passwd
att ~ Buffer overflow ~ Si scrive oltre lo spazio riservato in memoria, fino a cambiare che cosa esegue il programma. Colpisce soprattutto C e C++.
att ~ Man in the middle ~ Chi attacca si mette tra te e il servizio. HTTPS lo ferma, a meno che tu non accetti un certificato non valido.
att ~ Credential stuffing ~ Coppie email e password rubate altrove, provate in automatico su altri siti. Funziona solo se riusi le password.
att ~ Password spraying ~ Poche password comuni provate su moltissimi utenti, così nessun account si blocca. È il contrario del brute force.
att ~ Pass-the-hash ~ In Windows, con NTLM, basta l’hash della password per autenticarsi: non serve scoprirla.
att ~ Kerberoasting ~ Un utente di dominio qualsiasi chiede i ticket degli account di servizio e prova a scoprirne la password offline. Si limita con password lunghe e gMSA.
att ~ Ransomware a doppia estorsione ~ Prima rubano i dati, poi li cifrano. Il backup risolve la seconda parte, non la minaccia di pubblicarli.
att ~ Supply chain ~ Si colpisce un fornitore o una libreria per arrivare a chi la usa. Esempi: SolarWinds nel 2020, xz nel 2024.
att ~ MFA fatigue ~ Decine di richieste di conferma finché qualcuno preme Accetta. Se ne arriva una che non hai chiesto, rifiuta e cambia la password.
att ~ Reverse shell ~ È la vittima a collegarsi verso chi attacca, perché il traffico in uscita è spesso meno controllato di quello in entrata.
att ~ DoS e DDoS ~ Rendono un servizio irraggiungibile. Nel DDoS il traffico arriva da molti sistemi insieme, spesso una botnet.
att ~ Typosquatting ~ Domini o pacchetti con un nome quasi uguale a quello vero. Controlla lettera per lettera prima di installare con pip o npm.
dif ~ Minimo privilegio ~ Ogni utente e programma ha solo i permessi che gli servono, per il tempo che gli servono.
dif ~ Difesa in profondità ~ Più barriere indipendenti: se una cade, le altre tengono.
dif ~ Zero trust ~ Essere nella rete interna non basta per essere fidati: ogni accesso si verifica.
dif ~ Autenticazione a più fattori ~ Combina qualcosa che sai, che hai, che sei. App o chiave fisica sono meglio degli SMS, esposti al SIM swap.
dif ~ Passkey e FIDO2 ~ La chiave privata resta sul dispositivo ed è legata al dominio vero: su un sito falso non funziona. Per questo resistono al phishing.
dif ~ Password manager ~ Una password lunga e diversa per ogni sito, una sola da ricordare. Se non compila da solo, controlla il dominio.
dif ~ Backup 3-2-1 ~ Tre copie, su due supporti diversi, una lontana da casa. E prova il ripristino: un backup mai provato è una speranza.
dif ~ Conservare le password ~ Mai in chiaro e mai con MD5 o SHA-256 da soli, troppo veloci. Usa Argon2id, scrypt o bcrypt.
dif ~ Segmentazione ~ Dividere la rete in zone limita il movimento laterale. A casa: una rete separata per i dispositivi smart.
dif ~ Mettere in sicurezza SSH ~ In sshd_config. Prima controlla di riuscire a entrare con la chiave, poi riavvia il servizio. ~ PasswordAuthentication no
dif ~ HSTS ~ Dopo la prima visita il browser usa solo HTTPS per quel sito, anche se scrivi http. ~ Strict-Transport-Security: max-age=31536000; includeSubDomains
dif ~ Content-Security-Policy ~ Elenca da dove la pagina può caricare script e altre risorse. Se passa un XSS, ne limita i danni. ~ Content-Security-Policy: default-src 'self'
dif ~ Cookie di sessione ~ HttpOnly li nasconde a JavaScript, Secure li manda solo su HTTPS, SameSite limita le richieste da altri siti. ~ Set-Cookie: id=...; HttpOnly; Secure; SameSite=Lax
dif ~ Priorità alle patch ~ Correggi prima ciò che è già sfruttato davvero: la lista KEV della CISA è pubblica. Il punteggio CVSS viene dopo.
dif ~ Fasi della risposta a un incidente ~ Preparazione, identificazione, contenimento, eradicazione, ripristino, lezioni apprese.
dif ~ Ordine di volatilità ~ In un’analisi si raccoglie prima ciò che sparisce prima: memoria RAM, connessioni e processi, poi disco e backup.
dif ~ Isolare, non spegnere ~ Se un PC sembra compromesso, staccalo dalla rete ma lascialo acceso: spegnendolo perdi le prove in memoria.
dif ~ Regola Sigma e regola YARA ~ Sigma descrive che cosa cercare nei log, YARA che cosa cercare nei file. Entrambe si condividono tra strumenti diversi.`;
const slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const PILLS = P.split('\n').map(r => { const [cat, title, text, ...code] = r.split(' ~ '); return { id: slug(title), cat, title, text, code: code.join(' ~ ') }; });
/** Tre al giorno (concetto, comando, rete o difesa) tra quelle non ancora sapute stamattina: restano le stesse fino a sera. */
export function pillsOf(day, known = {}) {
  const n = Math.round(Date.parse(day) / 864e5);
  return [['def', 'att'], ['cmd'], ['net', 'dif']].map(cs => { const all = PILLS.filter(p => cs.includes(p.cat)), left = all.filter(p => !known[p.id] || known[p.id] >= day), a = left.length ? left : all; return a[(n * 13) % a.length]; });
}
