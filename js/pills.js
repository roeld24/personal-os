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
def ~ Superficie di attacco ~ Tutti i punti da cui si può provare a entrare: porte aperte, app web, account, dispositivi, persone. Ogni servizio spento la riduce.
def ~ Vettore di attacco ~ La strada usata per entrare: un’email, una vulnerabilità esposta, una chiavetta, credenziali rubate.
def ~ APT ~ Advanced Persistent Threat: gruppo organizzato, spesso legato a uno Stato, che resta nascosto a lungo per spiare o sabotare.
def ~ Threat intelligence ~ Informazioni su chi attacca, come e con quali strumenti, raccolte per decidere meglio le difese.
def ~ TTP ~ Tattiche, tecniche e procedure: il modo di lavorare di un attaccante. Cambia molto più lentamente di IP e hash.
def ~ Piramide del dolore ~ Ordina gli indicatori per quanto pesa a chi attacca doverli cambiare: gli hash quasi nulla, le TTP moltissimo.
def ~ Cyber Kill Chain ~ Modello di Lockheed Martin in sette fasi: ricognizione, armamento, consegna, sfruttamento, installazione, comando e controllo, azioni sull’obiettivo.
def ~ Comando e controllo (C2) ~ Il canale con cui chi attacca guida i sistemi compromessi. Spesso si nasconde nel normale traffico HTTPS o DNS.
def ~ Beaconing ~ Contatti brevi e regolari di un malware verso il suo server. La regolarità è l’indizio da cercare nei log.
def ~ Esfiltrazione ~ L’uscita non autorizzata dei dati dalla rete. Un segnale tipico è un traffico in uscita insolito per volume o orario.
def ~ Persistenza ~ Le tecniche per restare in un sistema dopo un riavvio: servizi, attività pianificate, chiavi di registro, chiavi SSH aggiunte.
def ~ Privilege escalation ~ Ottenere più permessi di quelli iniziali. Verticale: da utente ad amministratore. Orizzontale: verso un altro utente dello stesso livello.
def ~ Pivoting ~ Usare un sistema compromesso come ponte per raggiungere reti che dall’esterno non si vedono.
def ~ Living off the land ~ Attaccare con gli strumenti già presenti nel sistema, come PowerShell o certutil. Non c’è malware da riconoscere, quindi conta il comportamento.
def ~ Virus, worm e trojan ~ Il virus si attacca a un file e ha bisogno che venga aperto, il worm si diffonde da solo in rete, il trojan si finge un programma utile.
def ~ Rootkit ~ Software che nasconde sé stesso e altri programmi al sistema operativo. Se è nel kernel, la via sicura è reinstallare.
def ~ Botnet ~ Rete di dispositivi infetti comandati insieme, usata per DDoS, spam e tentativi di accesso. Mirai, nel 2016, era fatta soprattutto di dispositivi IoT.
def ~ Infostealer ~ Malware che ruba password salvate, cookie di sessione e wallet dal browser. Con un cookie valido si può entrare anche senza password né secondo fattore.
def ~ Fileless malware ~ Vive in memoria e usa strumenti legittimi, quindi lascia poche tracce su disco.
def ~ Sandbox ~ Ambiente isolato in cui eseguire un file sospetto e osservarlo. Alcuni malware la riconoscono e restano fermi.
def ~ Analisi statica e dinamica ~ Statica: studi il file senza eseguirlo. Dinamica: lo esegui in un ambiente isolato e guardi che cosa fa.
def ~ Penetration test e vulnerability assessment ~ Il vulnerability assessment elenca i punti deboli, il penetration test prova a sfruttarli per misurare l’impatto. Entrambi richiedono un’autorizzazione scritta.
def ~ Black, grey e white box ~ Quanto sa chi esegue il test: niente, qualcosa, tutto (codice e architettura compresi).
def ~ Regole di ingaggio ~ Il documento che stabilisce che cosa si può testare, quando, come e chi chiamare se qualcosa si rompe.
def ~ Bug bounty ~ Programma con cui un’azienda paga chi segnala vulnerabilità rispettando le sue regole. Fuori da quelle regole può essere un reato.
def ~ Divulgazione coordinata ~ Si avvisa prima il produttore, gli si dà tempo di correggere e solo dopo si pubblica. Il termine più usato è 90 giorni.
def ~ OWASP Top 10 ~ Elenco dei rischi più importanti per le applicazioni web, aggiornato ogni pochi anni. Il controllo degli accessi difettoso è ai primi posti.
def ~ EPSS ~ Stima, da 0 a 1, della probabilità che una CVE venga sfruttata nei prossimi 30 giorni. Completa il CVSS, che misura la gravità.
def ~ Entropia di una password ~ Misura in bit quanto è imprevedibile. Conta soprattutto la lunghezza: quattro o più parole scelte a caso battono otto caratteri strani.
def ~ Rainbow table ~ Tabelle precalcolate per risalire da un hash alla password. Un salt diverso per ogni utente le rende inutili.
def ~ Pepper ~ Segreto unito alle password prima dell’hash e conservato fuori dal database. Chi ruba solo il database non ce l’ha.
def ~ HMAC ~ Impronta calcolata con una chiave segreta. Dimostra che il messaggio è integro e viene da chi conosce la chiave.
def ~ AES ~ Cifrario simmetrico standard, a blocchi di 128 bit, con chiavi di 128, 192 o 256 bit.
def ~ ECB e GCM ~ In modalità ECB blocchi uguali danno cifrati uguali, e lo schema dei dati si vede. GCM cifra e controlla anche l’integrità.
def ~ Nonce ~ Numero da usare una volta sola. In AES-GCM riusarlo con la stessa chiave può rompere sia la riservatezza sia l’autenticità.
def ~ Diffie-Hellman ~ Permette a due parti di accordarsi su una chiave segreta parlando su un canale pubblico. Da solo non dice con chi stai parlando.
def ~ Certificato X.509 ~ Lega un nome, come un dominio, a una chiave pubblica. Lo firma un’autorità di certificazione.
def ~ Autorità di certificazione ~ Ente di cui browser e sistemi si fidano per firmare i certificati. Se viene compromessa, può firmare certificati falsi ma accettati.
def ~ Certificate Transparency ~ Registri pubblici dei certificati emessi. Cercando un dominio trovi anche certificati richiesti da altri e sottodomini dimenticati.
def ~ Crittografia post-quantistica ~ Algoritmi pensati per resistere ai computer quantistici. Nel 2024 il NIST ha pubblicato i primi standard, tra cui ML-KEM per scambiare chiavi.
def ~ Harvest now, decrypt later ~ Raccogliere oggi traffico cifrato per decifrarlo quando sarà possibile. Riguarda i dati che devono restare segreti per molti anni.
def ~ Steganografia ~ Nascondere un messaggio dentro un altro file, come un’immagine. Nasconde l’esistenza del messaggio, non lo cifra.
def ~ SSO ~ Single sign-on: un solo accesso per molte applicazioni. Comodo, ma l’account centrale va protetto molto bene.
def ~ OAuth 2.0 e OpenID Connect ~ OAuth delega un permesso senza dare la password. OpenID Connect ci aggiunge l’identità, cioè chi è l’utente.
def ~ JWT ~ Token in tre parti: intestazione, contenuto, firma. Il contenuto è solo codificato, quindi chiunque lo legge: non metterci segreti.
def ~ RBAC e ABAC ~ RBAC assegna i permessi in base al ruolo, ABAC in base ad attributi come reparto, orario o dispositivo.
def ~ DAC e MAC ~ Nel DAC decide il proprietario del file, come nei permessi Linux. Nel MAC decide una regola di sistema, come in SELinux.
def ~ Shadow IT ~ Programmi e servizi usati senza che l’IT lo sappia. Non si può proteggere ciò che non si conosce.
def ~ Responsabilità condivisa nel cloud ~ Il fornitore protegge l’infrastruttura, tu proteggi dati, account e configurazioni. Un archivio lasciato pubblico è colpa tua.
def ~ Container e macchina virtuale ~ La macchina virtuale ha un suo kernel, il container usa quello dell’host. Per questo il container è più leggero ma meno isolato.
def ~ DevSecOps ~ Portare i controlli di sicurezza dentro lo sviluppo e le pipeline, invece di aggiungerli alla fine.
def ~ SAST e DAST ~ SAST analizza il codice senza eseguirlo, DAST prova l’applicazione in funzione dall’esterno.
def ~ Threat modeling ~ Chiedersi, prima di costruire, che cosa può andare storto e come evitarlo. STRIDE è uno schema per non dimenticare nulla.
def ~ STRIDE ~ Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege.
def ~ Non ripudio ~ Chi ha compiuto un’azione non può negarla in modo credibile. Si ottiene con firme digitali e log affidabili.
def ~ Catena di custodia ~ Registro di chi ha avuto in mano una prova, quando e perché. Senza, la prova può perdere valore.
def ~ SOC ~ Security Operations Center: il gruppo che controlla gli allarmi. Il primo livello li smista, i livelli successivi indagano.
def ~ CSIRT ~ Gruppo che risponde agli incidenti. In Italia il CSIRT nazionale, CSIRT Italia, fa parte dell’ACN.
def ~ GDPR e violazione dei dati ~ Se c’è un rischio per le persone, la violazione va notificata al Garante entro 72 ore da quando se ne viene a conoscenza.
def ~ ISO/IEC 27001 ~ Norma internazionale per gestire la sicurezza delle informazioni. Certifica il sistema di gestione, non che i sistemi siano inviolabili.
def ~ NIST CSF 2.0 ~ Schema con sei funzioni: Govern, Identify, Protect, Detect, Respond, Recover. La prima è arrivata con la versione 2.0, nel 2024.
def ~ Accesso abusivo in Italia ~ L’articolo 615-ter del codice penale punisce chi entra senza permesso in un sistema protetto. Vale anche se non rubi e non rompi nulla.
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
cmd ~ Indirizzi IP del computer (Linux) ~ Versione breve: una riga per interfaccia. ~ ip -br a
cmd ~ Tabella di instradamento (Linux) ~ La riga default indica il gateway verso Internet. ~ ip route
cmd ~ Vicini nella rete locale ~ Mostra gli indirizzi MAC conosciuti. Due IP diversi con lo stesso MAC possono essere un segnale di ARP spoofing. ~ ip neigh
cmd ~ Configurazione di rete (Windows) ~ Mostra anche DNS, DHCP e indirizzo MAC. ~ ipconfig /all
cmd ~ Svuotare la cache DNS (Windows) ~ Utile dopo un cambio di DNS o se un nome porta all’indirizzo sbagliato. ~ ipconfig /flushdns
cmd ~ Connessioni con il processo (Windows) ~ In PowerShell. OwningProcess è il PID. ~ Get-NetTCPConnection -State Established | Select-Object RemoteAddress,RemotePort,OwningProcess
cmd ~ Provare una porta (Windows) ~ In PowerShell. TcpTestSucceeded dice se la porta risponde. ~ Test-NetConnection example.com -Port 443
cmd ~ Provare una porta (Linux) ~ -z controlla soltanto, -v mostra l’esito. ~ nc -zv example.com 443
cmd ~ Percorso verso un host ~ Mostra i router attraversati. Su Windows il comando è tracert. ~ traceroute example.com
cmd ~ A chi appartiene un dominio ~ Mostra registrar, date e server DNS. Un dominio registrato ieri è un indizio di phishing. ~ whois example.com
cmd ~ DNS inverso ~ Dall’indirizzo IP al nome. ~ dig -x 8.8.8.8 +short
cmd ~ Chiedere a un DNS preciso ~ Confronta la risposta di un altro server con quella del tuo. ~ dig @1.1.1.1 example.com
cmd ~ Controllare SPF ~ Cerca la riga che comincia con v=spf1. ~ dig +short TXT example.com
cmd ~ Controllare DMARC ~ Cerca p=none, p=quarantine o p=reject: è ciò che succede alle email non valide. ~ dig +short TXT _dmarc.example.com
cmd ~ Nmap e sistema operativo ~ -O prova a riconoscere il sistema e richiede i privilegi di root. Solo su sistemi autorizzati. ~ sudo nmap -O 192.168.1.10
cmd ~ Nmap su porte UDP ~ È lenta, quindi parti dalle porte più comuni. Solo su sistemi autorizzati. ~ sudo nmap -sU --top-ports 20 192.168.1.10
cmd ~ Salvare i risultati di Nmap ~ -oA crea tre file: testo, XML e formato per grep. ~ nmap -sV -oA scansione 192.168.1.10
cmd ~ Cifrari TLS di un server ~ Lo script elenca versioni e cifrari accettati e dà un voto. Solo su sistemi autorizzati. ~ nmap --script ssl-enum-ciphers -p 443 192.168.1.10
cmd ~ Leggere un file pcap ~ -r legge una cattura salvata, -A mostra il contenuto come testo. ~ tcpdump -nn -A -r cattura.pcap
cmd ~ Wireshark: solo i SYN ~ Mostra i tentativi di apertura. Tanti verso porte diverse da un solo IP sono una scansione. ~ tcp.flags.syn == 1 && tcp.flags.ack == 0
cmd ~ Wireshark: query DNS ~ Trova le richieste DNS che contengono una parola. ~ dns.qry.name contains "example"
cmd ~ Wireshark: moduli inviati in chiaro ~ Con HTTP senza TLS i dati dei moduli, password comprese, si leggono così. ~ http.request.method == "POST"
cmd ~ Seguire un reindirizzamento ~ -L segue i salti, -s toglie la barra, -o scarta il contenuto, -w stampa la destinazione finale. ~ curl -sLo /dev/null -w "%{url_effective}\\n" https://example.com
cmd ~ Vedere lo scambio TLS con curl ~ -v mostra certificato, versione di TLS e intestazioni. ~ curl -v https://example.com
cmd ~ Scadenza di un certificato su file ~ Mostra solo la data di fine validità. ~ openssl x509 -enddate -noout -in cert.pem
cmd ~ Generare un segreto casuale ~ 32 byte casuali in Base64: adatti a una chiave o a un token. ~ openssl rand -base64 32
cmd ~ Calcolare un HMAC ~ Se cambia il messaggio o la chiave, cambia il risultato. ~ echo -n "messaggio" | openssl dgst -sha256 -hmac "chiave"
cmd ~ Cifrare un file con GPG ~ -c usa una passphrase e crea file.txt.gpg. L’originale resta: decidi tu se cancellarlo. ~ gpg -c file.txt
cmd ~ Verificare una firma GPG ~ Serve la chiave pubblica di chi ha firmato, presa da una fonte affidabile. ~ gpg --verify file.iso.sig file.iso
cmd ~ Decodificare Base64 ~ Frequente nei log e negli script sospetti. ~ echo "Y2lhbw==" | base64 -d
cmd ~ Vedere i byte di un file ~ I primi byte rivelano il tipo: 4d5a è un eseguibile Windows, 25504446 un PDF. ~ xxd file.bin | head
cmd ~ Metadati di un file ~ Autore, programma, data e a volte la posizione GPS di una foto. ~ exiftool foto.jpg
cmd ~ Cercare testo in una cartella ~ -r nelle sottocartelle, -i ignora le maiuscole, -n mostra il numero di riga. ~ grep -rin "password" /etc 2>/dev/null
cmd ~ File modificati da poco ~ Quelli cambiati nelle ultime 24 ore: un buon punto di partenza in un’indagine. ~ find /etc -type f -mtime -1
cmd ~ File scrivibili da tutti ~ Se uno viene eseguito da root, chiunque può prendere il controllo del sistema. ~ find / -xdev -type f -perm -0002 2>/dev/null
cmd ~ Capability dei programmi ~ Permessi speciali più fini del SUID. cap_setuid su un interprete è pericoloso. ~ getcap -r / 2>/dev/null
cmd ~ Processi ad albero ~ Vedi chi ha avviato chi. Una shell nata da un server web è un pessimo segno. ~ ps auxf
cmd ~ Programma dietro un processo ~ Sostituisci 1234 con il PID. Se compare (deleted), il file è stato cancellato dopo l’avvio. ~ sudo ls -l /proc/1234/exe
cmd ~ Attività pianificate dell’utente ~ Controlla anche /etc/crontab e le cartelle /etc/cron.*. Sono un posto classico per la persistenza. ~ crontab -l
cmd ~ Timer di systemd ~ L’alternativa moderna a cron, spesso dimenticata nei controlli. ~ systemctl list-timers --all
cmd ~ Servizi avviati all’accensione ~ Spegni quelli che non riconosci e non ti servono, dopo aver verificato che cosa sono. ~ systemctl list-unit-files --state=enabled
cmd ~ Utenti con UID 0 ~ Dovrebbe comparire solo root. Un altro nome è un amministratore nascosto. ~ awk -F: '$3 == 0 {print $1}' /etc/passwd
cmd ~ Utenti con una shell ~ Chi può aprire una sessione. Un account di servizio qui è sospetto. ~ grep -E "(bash|zsh|sh)$" /etc/passwd
cmd ~ Chiavi SSH autorizzate ~ Chi ha una chiave qui entra senza password. Controlla di riconoscerle tutte. ~ cat ~/.ssh/authorized_keys
cmd ~ Impronta di una chiave SSH ~ Confrontala con quella che ti viene mostrata alla prima connessione. ~ ssh-keygen -lf ~/.ssh/id_ed25519.pub
cmd ~ Copiare la chiave SSH su un server ~ Aggiunge la tua chiave pubblica a quelle autorizzate. La privata non si sposta mai. ~ ssh-copy-id utente@server
cmd ~ Controllare sshd prima di riavviare ~ Se non stampa nulla, la configurazione è valida. Evita di restare chiuso fuori. ~ sudo sshd -t
cmd ~ Stato di fail2ban ~ Mostra gli IP bloccati per troppi tentativi SSH. ~ sudo fail2ban-client status sshd
cmd ~ IP con più tentativi SSH falliti ~ Conta gli indirizzi nel log di Debian e Ubuntu e li ordina. ~ sudo grep "Failed password" /var/log/auth.log | grep -oE "[0-9]+(\\.[0-9]+){3}" | sort | uniq -c | sort -rn | head
cmd ~ IP più attivi su un sito ~ Conta le richieste per indirizzo nel log di Nginx. ~ awk '{print $1}' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head
cmd ~ Regole del firewall (Linux) ~ Su sistemi con nftables. Con iptables usa: iptables -L -n -v. ~ sudo nft list ruleset
cmd ~ Aggiornamenti disponibili (Debian, Ubuntu) ~ Nell’elenco, quelli di sicurezza contengono -security. ~ sudo apt update && apt list --upgradable
cmd ~ Vulnerabilità nelle dipendenze Node ~ Controlla le librerie del progetto. Leggi il risultato prima di usare npm audit fix. ~ npm audit
cmd ~ Vulnerabilità nelle dipendenze Python ~ Strumento da installare con pip install pip-audit. ~ pip-audit -r requirements.txt
cmd ~ Scansione di un’immagine Docker ~ Trivy cerca CVE note nei pacchetti dell’immagine. ~ trivy image nginx:latest
cmd ~ Con che utente gira un container ~ Se la risposta è vuota, gira come root. ~ docker inspect --format '{{.Config.User}}' nome
cmd ~ Attività pianificate (Windows) ~ In PowerShell. Un posto tipico per la persistenza. ~ Get-ScheduledTask | Where-Object State -ne 'Disabled'
cmd ~ Programmi all’avvio (Windows) ~ Legge una delle chiavi Run. Guarda anche la stessa chiave in HKCU. ~ reg query HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\Run
cmd ~ Processi con riga di comando (Windows) ~ In PowerShell. Cerca comandi lunghi e codificati. ~ Get-CimInstance Win32_Process | Select-Object ProcessId,Name,CommandLine
cmd ~ Chi è amministratore (Windows) ~ Con Windows in italiano il gruppo è lo stesso: Administrators. ~ net localgroup Administrators
cmd ~ Privilegi dell’utente (Windows) ~ SeImpersonatePrivilege su un account di servizio è spesso una strada verso SYSTEM. ~ whoami /priv
cmd ~ Stato di Microsoft Defender ~ In PowerShell. Controlla RealTimeProtectionEnabled e l’età delle firme. ~ Get-MpComputerStatus
cmd ~ Firma di un programma (Windows) ~ In PowerShell. Valid vuol dire firmato e non modificato, non per forza innocuo. ~ Get-AuthenticodeSignature .\\setup.exe
cmd ~ Integrità dei file di Windows ~ Da un terminale come amministratore: confronta e ripara i file di sistema. ~ sfc /scannow
net ~ Porta 22, SSH ~ Accesso remoto cifrato su TCP. Va protetta con chiavi al posto delle password.
net ~ Porta 53, DNS ~ Traduce i nomi in indirizzi. Usa UDP, e TCP per risposte grandi e trasferimenti di zona.
net ~ Porte 80 e 443 ~ HTTP in chiaro e HTTPS cifrato con TLS. HTTP/3 usa la 443 su UDP, con QUIC.
net ~ Porta 445, SMB ~ Condivisione di file di Windows. Non va mai esposta su Internet: è la porta sfruttata da WannaCry nel 2017.
net ~ Porta 3389, RDP ~ Desktop remoto di Windows. Esposta su Internet è uno degli ingressi preferiti dei ransomware: mettila dietro una VPN.
net ~ Porte della posta ~ 25 tra server, 587 per l’invio con STARTTLS, 465 per l’invio con TLS da subito, 993 per IMAP cifrato.
net ~ Porte 389 e 636, LDAP ~ La directory aziendale, come Active Directory. La 389 parte in chiaro, la 636 è cifrata con TLS.
net ~ Porta 88, Kerberos ~ Autenticazione a biglietti di Active Directory. Vederla aperta con 389 e 445 fa pensare a un domain controller.
net ~ Porte dei database ~ 3306 MySQL, 5432 PostgreSQL, 1433 SQL Server, 27017 MongoDB, 6379 Redis. Nessuna dovrebbe essere raggiungibile da Internet.
net ~ Three-way handshake ~ Una connessione TCP si apre con SYN, SYN-ACK, ACK. UDP non ha apertura: spedisce e basta.
net ~ Aperta, chiusa, filtrata ~ Porta aperta: risponde SYN-ACK. Chiusa: risponde RST. Filtrata: nessuna risposta, di solito c’è un firewall.
net ~ Indirizzi privati ~ 10.0.0.0/8, 172.16.0.0/12 e 192.168.0.0/16. Non viaggiano su Internet e passano dal NAT.
net ~ Leggere una /24 ~ I primi 24 bit sono la rete, restano 8 bit: 256 indirizzi, 254 utilizzabili. Ogni bit in più dimezza la rete.
net ~ ARP ~ Associa un indirizzo IP a un indirizzo MAC nella rete locale. Non verifica chi risponde, e per questo si può falsificare.
net ~ SPF, DKIM, DMARC ~ SPF elenca chi può spedire per un dominio, DKIM firma il messaggio, DMARC dice che cosa fare se i controlli falliscono.
net ~ TLS 1.2 e 1.3 ~ Sono le versioni da usare. SSL, TLS 1.0 e 1.1 sono superati. La 1.3 è più veloce e offre sempre forward secrecy con i certificati.
net ~ Porta 21, FTP ~ Trasferimento file senza cifratura. La 21 è per i comandi, i dati passano su un’altra porta.
net ~ Porta 23, Telnet ~ Terminale remoto in chiaro. Aperta su router e telecamere è un bersaglio fisso delle botnet.
net ~ Porte 67 e 68, DHCP ~ Assegnano gli indirizzi, su UDP: 67 il server, 68 il client. Un server DHCP abusivo può dirottare il traffico.
net ~ Porta 69, TFTP ~ Trasferimento file minimo su UDP, senza autenticazione. Si usa per avviare o configurare apparati di rete.
net ~ Porta 123, NTP ~ Sincronizza l’ora, su UDP. Con orologi sbagliati i log non si confrontano e Kerberos rifiuta gli accessi.
net ~ Porte 137, 138 e 139, NetBIOS ~ Vecchia condivisione di Windows. Se non servono, vanno chiuse: rivelano nomi e risorse.
net ~ Porta 135, RPC di Windows ~ Indica su quali porte rispondono gli altri servizi. Va tenuta dentro la rete interna.
net ~ Porte 161 e 162, SNMP ~ Gestione degli apparati, su UDP. Le versioni 1 e 2c usano una parola in chiaro, spesso public: usa la 3.
net ~ Porta 514, syslog ~ Invio dei log, di solito su UDP e in chiaro. La versione cifrata con TLS usa la 6514.
net ~ Porte 1812 e 1813, RADIUS ~ Autenticazione centralizzata per Wi-Fi aziendale e VPN: 1812 per l’accesso, 1813 per la contabilità.
net ~ Porta 2049, NFS ~ Condivisione di file in ambiente Unix. Un’esportazione con no_root_squash è un rischio serio.
net ~ Porte 5985 e 5986, WinRM ~ Gestione remota di Windows, usata da PowerShell: 5985 su HTTP, 5986 su HTTPS.
net ~ Porta 5900, VNC ~ Desktop remoto, spesso con password debole e senza cifratura. Falla passare in un tunnel SSH o in una VPN.
net ~ Porta 2375, Docker ~ API di Docker senza cifratura né autenticazione. Se è esposta, chiunque può diventare root sull’host.
net ~ Porta 6443, Kubernetes ~ API del cluster. Non lasciarla aperta a tutta Internet.
net ~ Porta 9200, Elasticsearch ~ Lasciata aperta senza autenticazione ha causato molte fughe di dati.
net ~ Porta 51820, WireGuard ~ Porta UDP abituale di questa VPN. Non risponde a chi non ha una chiave valida, quindi una scansione non la distingue.
net ~ Porte note, registrate, dinamiche ~ Da 0 a 1023 sono note, da 1024 a 49151 registrate, da 49152 a 65535 dinamiche. In Linux sotto la 1024 servono privilegi.
net ~ Modello OSI ~ Sette livelli: fisico, collegamento, rete, trasporto, sessione, presentazione, applicazione. Un firewall classico lavora sui livelli 3 e 4, un WAF sul 7.
net ~ TCP e UDP ~ TCP conferma e riordina, UDP spedisce senza controlli ma è più rapido. DNS, voce e giochi usano spesso UDP.
net ~ Flag TCP ~ SYN apre, ACK conferma, FIN chiude con ordine, RST interrompe subito, PSH chiede di consegnare i dati senza attendere.
net ~ TTL e sistema operativo ~ Il valore iniziale è di solito 64 per Linux e macOS, 128 per Windows. Ogni router toglie 1.
net ~ ICMP ~ Messaggi di controllo della rete, come il ping. Non usa porte. Bloccarlo del tutto crea problemi, soprattutto con IPv6.
net ~ NAT non è un firewall ~ Nasconde gli indirizzi interni e scarta di solito ciò che nessuno ha chiesto, ma non controlla il traffico. UPnP può aprirlo da solo.
net ~ VLAN ~ Divide uno switch in reti separate. Per passare da una all’altra serve un router o un firewall, ed è lì che metti le regole.
net ~ DMZ ~ Zona intermedia per i server raggiungibili da Internet. Se uno cade, la rete interna resta separata.
net ~ Proxy e reverse proxy ~ Il proxy sta davanti agli utenti e decide dove possono andare. Il reverse proxy sta davanti ai server e riceve le richieste al posto loro.
net ~ IPv6 dimenticato ~ Molti sistemi lo hanno attivo senza che nessuno lo controlli. Le regole del firewall vanno scritte anche per IPv6.
net ~ Indirizzo 127.0.0.1 ~ È il computer stesso. Un servizio in ascolto solo qui non è raggiungibile dalla rete, uno su 0.0.0.0 sì.
net ~ Indirizzi 169.254 ~ Se il tuo PC ne ha uno, non ha trovato il DHCP. Nel cloud 169.254.169.254 espone i metadati della macchina, bersaglio tipico di SSRF.
net ~ Record DNS principali ~ A è IPv4, AAAA IPv6, MX la posta, CNAME un alias, TXT testo libero, NS i server del dominio, CAA chi può emettere certificati.
net ~ DNSSEC ~ Firma le risposte DNS, così non si possono falsificare. Non le cifra: chi osserva la rete vede comunque che cosa chiedi.
net ~ DoH e DoT ~ DNS cifrato dentro HTTPS, porta 443, o dentro TLS, porta 853. Nascondono le richieste alla rete locale, non al server DNS che le riceve.
net ~ Codici di stato HTTP ~ 2xx riuscito, 3xx reindirizzamento, 4xx errore del client, 5xx errore del server. Tanti 404 di fila nei log possono essere una scansione.
net ~ Metodi HTTP ~ GET legge, POST invia, PUT sostituisce, PATCH modifica, DELETE elimina. Una GET non dovrebbe mai cambiare dati.
net ~ Same-origin policy ~ Il browser impedisce a un sito di leggere le risposte di un altro. L’origine è fatta di schema, dominio e porta.
net ~ CORS ~ Intestazioni con cui un server permette ad altri siti di leggere le sue risposte. Riflettere qualsiasi origine e accettare credenziali apre un buco.
net ~ SNI ~ Durante l’apertura di TLS il nome del sito viaggia di solito in chiaro. Per questo la rete può sapere quale sito visiti, ma non quale pagina.
net ~ WPA2 e WPA3 ~ In WPA2 chi cattura l’handshake può provare le password offline. WPA3 lo impedisce, se non resta attiva la modalità mista.
net ~ BGP ~ Il protocollo con cui le reti di Internet si scambiano i percorsi. Un annuncio sbagliato o malevolo può deviare il traffico di altri.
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
att ~ Whaling ~ Phishing mirato ai dirigenti, che possono autorizzare pagamenti o accessi importanti.
att ~ Business email compromise ~ Email credibili, a volte da caselle vere violate, che chiedono un bonifico o un cambio di IBAN. Verifica sempre per telefono, su un numero che conosci già.
att ~ Smishing e vishing ~ Phishing via SMS e via telefono. Il numero mostrato si può falsificare: richiama tu, usando il numero ufficiale.
att ~ Quishing ~ Phishing con un codice QR, che nasconde l’indirizzo e sposta la vittima sul telefono. Guarda l’URL prima di aprirlo.
att ~ Pretexting ~ Inventare una storia credibile, come un falso tecnico, per ottenere informazioni o accessi.
att ~ Tailgating ~ Entrare in un’area riservata seguendo qualcuno che ha il badge. Tenere la porta per gentilezza è il punto debole.
att ~ Baiting con chiavette USB ~ Una chiavetta lasciata in giro conta sulla curiosità. Alcune si fingono tastiere e scrivono comandi da sole.
att ~ ClickFix ~ Un falso controllo o errore chiede di premere Win+R e incollare un comando. Nessun sito serio lo chiede: stai eseguendo tu il malware.
att ~ Watering hole ~ Si compromette un sito frequentato dal gruppo da colpire, e si aspetta che le vittime lo visitino.
att ~ Adversary in the middle ~ Un falso sito fa da ponte verso quello vero e ruba il cookie di sessione, aggirando i codici a tempo. Passkey e FIDO2 lo fermano.
att ~ Session hijacking ~ Si ruba il cookie di sessione e si entra come la vittima, senza password. Uscire dall’account dovrebbe annullare la sessione anche sul server.
att ~ SIM swap ~ Si convince l’operatore a spostare il tuo numero su un’altra SIM e si ricevono i tuoi SMS. Un telefono senza rete all’improvviso è un segnale.
att ~ XSS riflesso, salvato e DOM ~ Riflesso: arriva con il link. Salvato: resta nel sito e colpisce tutti. DOM: nasce nel JavaScript della pagina.
att ~ Blind SQL injection ~ La pagina non mostra dati né errori, ma cambia o rallenta a seconda della risposta. Si estraggono i dati un pezzo alla volta.
att ~ Command injection ~ L’input finisce in un comando di sistema. Si evita chiamando il programma con argomenti separati, senza passare dalla shell. ~ 127.0.0.1; id
att ~ Template injection (SSTI) ~ L’input viene valutato dal motore di template del server. Se questa prova restituisce 49, c’è un problema. ~ {{7*7}}
att ~ XXE ~ Un parser XML mal configurato legge entità esterne e può restituire file del server. Si risolve disattivando DTD ed entità esterne.
att ~ Deserializzazione insicura ~ Ricostruire oggetti da dati non fidati può far eseguire codice. In Python non usare mai pickle su dati che arrivano da fuori.
att ~ File upload pericoloso ~ Se un file caricato può essere eseguito dal server, diventa una web shell. Controlla il tipo, cambia nome e salva fuori dalla cartella web.
att ~ Web shell ~ Piccola pagina caricata sul server che esegue comandi. Cerca file nuovi nelle cartelle del sito e richieste POST verso pagine insolite.
att ~ Open redirect ~ Un sito fidato rimanda a un indirizzo scelto da chi attacca: il link sembra buono, la destinazione no.
att ~ Clickjacking ~ Una pagina invisibile sopra un’altra ti fa cliccare dove non vuoi. Si evita con frame-ancestors nella Content-Security-Policy.
att ~ Race condition ~ Due richieste nello stesso istante superano un controllo pensato per una sola, come usare due volte lo stesso buono.
att ~ Mass assignment ~ L’API accetta campi che non dovresti poter cambiare, come il ruolo. Si evita elencando i campi permessi. ~ {"nome":"Anna","ruolo":"admin"}
att ~ Subdomain takeover ~ Un record DNS punta a un servizio che non usi più e chiunque può registrarlo. Togli i record quando spegni un servizio.
att ~ ARP spoofing ~ In rete locale si dichiara che l’IP del gateway corrisponde al proprio MAC, e il traffico passa da chi attacca.
att ~ DNS poisoning ~ Una risposta falsa finisce nella cache del DNS e manda gli utenti all’indirizzo sbagliato.
att ~ Evil twin ~ Una rete Wi-Fi con lo stesso nome di quella vera. Il telefono può collegarsi da solo: elimina le reti pubbliche salvate.
att ~ SYN flood ~ Tantissime connessioni iniziate e mai completate riempiono la memoria del server. Si attenua con i SYN cookie.
att ~ Amplificazione DDoS ~ Piccole richieste con mittente falsificato generano grandi risposte verso la vittima. DNS, NTP e memcached mal configurati sono usati per questo.
att ~ Golden ticket ~ Con l’hash dell’account krbtgt si creano ticket Kerberos validi per chiunque nel dominio. Per rimediare la password di krbtgt va cambiata due volte.
att ~ DCSync ~ Chi ha i permessi di replica si finge un domain controller e chiede gli hash delle password. Controlla chi ha quei permessi.
att ~ LLMNR poisoning ~ In una rete Windows si risponde per primi alle richieste di nomi non trovati e si raccolgono hash. Si disattivano LLMNR e NBT-NS.
att ~ DLL hijacking ~ Un programma carica una DLL malevola messa in una cartella controllata prima di quella giusta.
att ~ Prompt injection ~ Istruzioni nascoste in un testo che un assistente AI legge lo portano a fare altro. Per questo va limitato ciò che l’assistente può fare da solo.
att ~ Dependency confusion ~ Un pacchetto pubblico con lo stesso nome di uno interno, e versione più alta, viene installato al suo posto.
att ~ Insider threat ~ Il pericolo viene da chi ha già accesso, per dolo o per errore. Si riduce con minimo privilegio, log e revoca immediata a chi va via.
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
dif ~ Regola Sigma e regola YARA ~ Sigma descrive che cosa cercare nei log, YARA che cosa cercare nei file. Entrambe si condividono tra strumenti diversi.
dif ~ Query parametrizzate ~ Il database riceve separati il comando e i dati, così un dato non può diventare un comando. ~ cur.execute("SELECT * FROM utenti WHERE email = %s", (email,))
dif ~ Validare gli input ~ Definisci che cosa è ammesso e rifiuta il resto. Un elenco di cose vietate ne dimentica sempre qualcuna. E controlla sul server, non solo nel browser.
dif ~ Escape dell’output ~ Trasforma i caratteri speciali nel punto in cui il dato viene mostrato. HTML, attributi, URL e JavaScript vogliono regole diverse.
dif ~ Rate limiting ~ Limita i tentativi per account e per indirizzo. Rallenta brute force, credential stuffing e abusi delle API.
dif ~ Messaggi di errore ~ All’utente un messaggio generico, i dettagli nel log. “Password errata” conferma che quell’account esiste.
dif ~ Segreti fuori dal codice ~ Chiavi e password vanno in variabili d’ambiente o in un gestore di segreti. Aggiungi .env a .gitignore prima del primo commit.
dif ~ Chiave finita online ~ Prima revocala e creane un’altra, poi pulisci il repository e guarda i log. I bot trovano le chiavi pubblicate in pochi minuti.
dif ~ Fissare le versioni ~ Usa un lockfile e installa da quello, così nessuno ti cambia una libreria sotto. ~ npm ci
dif ~ WAF ~ Filtra il traffico web malevolo. Fa guadagnare tempo, ma non sostituisce la correzione del codice.
dif ~ Allowlist di applicazioni ~ Si esegue solo ciò che è approvato. Su Windows si fa con AppLocker o App Control.
dif ~ Hardening ~ Ridurre un sistema all’essenziale: servizi inutili spenti, password predefinite cambiate, permessi stretti. I CIS Benchmark sono guide già pronte.
dif ~ Account amministratore separato ~ Usa un account normale per posta e web e uno diverso per amministrare. Un clic sbagliato farà molti meno danni.
dif ~ LAPS ~ Dà a ogni PC Windows del dominio una password di amministratore locale diversa e la cambia da solo. Ostacola il movimento laterale.
dif ~ Accesso just-in-time ~ I privilegi alti si attivano solo quando servono e scadono da soli.
dif ~ Conferma con numero ~ Nelle app di autenticazione, scrivere il numero mostrato sullo schermo rende inutile bombardare l’utente di richieste.
dif ~ Codici di recupero ~ Salvali quando attivi il secondo fattore, fuori dal telefono. Se lo perdi, sono l’unico modo per rientrare.
dif ~ TOTP ~ I codici di sei cifre nascono da un segreto condiviso e dall’ora, di solito ogni 30 secondi. Funzionano senza rete, ma si possono rubare con il phishing.
dif ~ Controllare se una password è trapelata ~ Have I Been Pwned riceve solo i primi 5 caratteri dell’hash SHA-1, quindi non vede mai la password.
dif ~ Quando cambiare password ~ Non ogni 90 giorni per abitudine: porta a scegliere varianti prevedibili. Cambiala se c’è un sospetto o una violazione.
dif ~ Cifrare il disco ~ BitLocker, FileVault o LUKS proteggono i dati se il PC viene rubato da spento. Conserva la chiave di recupero altrove.
dif ~ Backup immutabile ~ Una copia che nessuno può modificare o cancellare per un periodo, nemmeno un amministratore. È quella che salva dal ransomware.
dif ~ Log centralizzati ~ Spedisci i log a un altro sistema: chi compromette una macchina cancella per prima cosa quelli locali.
dif ~ Che cosa registrare ~ Accessi riusciti e falliti, cambi di permessi, azioni amministrative. Mai password, token o numeri di carta.
dif ~ Ora sincronizzata ~ Se tutti i sistemi usano NTP e registrano in UTC, ricostruire un incidente è molto più semplice.
dif ~ Baseline ~ Sapere che cosa è normale per una rete. Senza, non puoi riconoscere un’anomalia.
dif ~ Canary token ~ File o link esca che avvisano appena qualcuno li apre. Costano poco e danno quasi zero falsi allarmi.
dif ~ Threat hunting ~ Cercare un intruso partendo da un’ipotesi, senza aspettare un allarme.
dif ~ Tabletop exercise ~ Simulare un incidente a voce, attorno a un tavolo. Scopre in un’ora numeri mancanti e decisioni che nessuno sa prendere.
dif ~ Playbook ~ Passaggi già scritti per un tipo di incidente. Durante un attacco non è il momento di inventare.
dif ~ Tempo di rilevamento e di risposta ~ MTTD è quanto ci metti ad accorgerti, MTTR quanto a rimediare. Abbassarli riduce i danni più di molti strumenti.
dif ~ Filtrare il traffico in uscita ~ Molti bloccano solo ciò che entra. Limitare ciò che esce ostacola comando e controllo ed esfiltrazione.
dif ~ VPN ~ Cifra il traffico fino al server VPN e dà accesso a una rete privata. Non rende anonimi e non protegge dal phishing.
dif ~ Wi-Fi di casa ~ WPA3 o WPA2 con password lunga, WPS spento, firmware aggiornato, password del router cambiata, rete ospiti per amici e dispositivi smart.
dif ~ Macro di Office ~ Da qualche anno sono bloccate nei file scaricati da Internet. Se un documento ti chiede di sbloccarle, è quasi certamente un attacco.
dif ~ Verificare un’email sospetta ~ Controlla il dominio del mittente, passa sui link senza cliccare, guarda SPF e DKIM nelle intestazioni. Se c’è urgenza, è un motivo in più per fermarsi.
dif ~ Container più sicuri ~ Utente non root, file system in sola lettura, nessun privilegio extra, immagini piccole e aggiornate. ~ docker run --read-only --cap-drop ALL --user 1000 immagine
dif ~ Dispositivi a fine supporto ~ Un router o un sistema senza aggiornamenti resta vulnerabile per sempre. Va sostituito o isolato.
dif ~ Subresource Integrity ~ Il browser rifiuta uno script esterno se la sua impronta è diversa da quella attesa. ~ <script src="https://cdn.example/x.js" integrity="sha384-..." crossorigin="anonymous"></script>`;
const slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const PILLS = P.split('\n').map(r => { const [cat, title, text, ...code] = r.split(' ~ '); return { id: slug(title), cat, title, text, code: code.join(' ~ ') }; });
/** Tre al giorno (concetto, comando, rete o difesa) tra quelle non ancora sapute stamattina: restano le stesse fino a sera. Il passo primo evita ripetizioni finché non sono uscite tutte. */
export function pillsOf(day, known = {}) {
  const n = Math.round(Date.parse(day) / 864e5);
  return [['def', 'att'], ['cmd'], ['net', 'dif']].map(cs => { const all = PILLS.filter(p => cs.includes(p.cat)), left = all.filter(p => !known[p.id] || known[p.id] >= day), a = left.length ? left : all; return a[n * [37, 41, 43].find(k => a.length % k) % a.length]; });
}
