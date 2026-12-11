(() => {
'use strict';
/* ================= i18n ================= */
const T = {
en:{tagline:"Real calls. Real presence.",chat:"Chat",voice:"Voice",video:"Video",home_hint:"Choose how to connect",choose_char:"Choose Character",custom_tile:"Custom Character & Voice",
 photoreal:"Photoreal",stylized:"Stylized", robot:"Robot",alien:"Alien",animal:"Animal",custom_short:"Custom",sort_used:"Most used",sort_recent:"Recent",sort_popular:"Popular",sort_newest:"Newest",synthetic_note:"All characters are synthetic AI personas. They always disclose they are AI.",designer_title:"Custom Character & Voice",
 gender:"Gender",female:"Female",male:"Male",age:"Age",style:"Style",accent:"Accent",language:"Language",tone:"Tone",preview_voice:"Preview Voice Aura",use_char:"Use this character",
 warm:"Warm",executive:"Executive",casual:"Casual",playful:"Playful",neutral:"Neutral",us:"US",uk:"UK",israeli:"Israeli",french:"French",hebrew:"Hebrew",english:"English",spanish:"Spanish",
 soft:"Soft",balanced:"Balanced",bold:"Bold",contact_title:"Who to call",change:"Change",platform:"Platform",any:"Any",phone:"Phone",target_label:"Number, contact or handle",
 target_ph:"+1 555 010 0199",topic_label:"Topic / call brief",topic_ph:"Book a table for two, Friday 20:00",pizza:"Pizza",hotel:"Hotel",support:"Support",
 consent:"Device phone permission",granted:"Granted",denied:"Not granted",start_as:"Start session as",ai_badge:"AI persona",ready:"Ready",dial:"Start call",framing:"Framing",scene:"Scene",
 f_face:"Face",f_shoulders:"Shoulders",f_medium:"Medium",f_full:"Full Body",s_studio:"Studio",s_tv:"TV News",s_golf:"Golf",s_mars:"Mars",
 whisper_ph:"Whisper to bot - only bot hears",whispered:"Whispered - only the bot hears",chat_ph:"Type a message",end:"End",report_title:"Call report",replay:"Replay summary",done:"Done",
 r1:"Table for 2 confirmed, Friday 20:00",r2:"Total 148 NIS, pay on arrival",r_only:"Table for 2 confirmed, Friday 20:00 - 148 NIS",
 settings:"Settings",video_quality:"Video quality",orientation:"Orientation",aura_fx:"Live Voice Aura FX",ambient:"Ambient sound",ui_sounds:"UI sounds",summary:"Post-call summary",
 ultra_short:"Ultra-Short",two_bullets:"2 Bullets",hd:"HD",ultra:"Ultra",auto:"Auto",portrait:"Portrait",landscape:"Landscape",lang_set:"Language",
 bot1:"Hi, I am an AI assistant calling for you. What would you like me to settle?",bot2:"Understood. I will keep it short and confirm the details.",
 cap1:"Hello, I am an AI assistant calling on behalf of a customer.",cap2:"Table for two this Friday at 8 PM, is that possible?",cap3:"Great, and what is the total?",
 sub_consent:"Calls only with your explicit consent",sub_aura:"Reactive ring around the character",sub_amb:"Soft background atmosphere"},
he:{tagline:"שיחות אמיתיות. נוכחות אמיתית.",chat:"צ׳ט",voice:"קול",video:"וידאו",home_hint:"בחר איך להתחבר",choose_char:"בחר דמות",custom_tile:"דמות וקול מותאמים",
 photoreal:"פוטוריאליסטי",stylized:"מעוצב", robot:"רובוט",alien:"חייזר",animal:"חיה",custom_short:"מותאם",sort_used:"הכי שימושי",sort_recent:"אחרונים",sort_popular:"פופולרי",sort_newest:"חדשים",synthetic_note:"כל הדמויות הן פרסונות AI סינתטיות. הן תמיד מגלות שהן AI.",designer_title:"דמות וקול מותאמים",
 gender:"מגדר",female:"נקבה",male:"זכר",age:"גיל",style:"סגנון",accent:"מבטא",language:"שפה",tone:"טון",preview_voice:"תצוגה מקדימה של הקול",use_char:"השתמש בדמות הזו",
 warm:"חם",executive:"מנהלי",casual:"קליל",playful:"שובב",neutral:"ניטרלי",us:"ארה״ב",uk:"בריטי",israeli:"ישראלי",french:"צרפתי",hebrew:"עברית",english:"אנגלית",spanish:"ספרדית",
 soft:"רך",balanced:"מאוזן",bold:"נחרץ",contact_title:"למי להתקשר",change:"החלף",platform:"פלטפורמה",any:"הכול",phone:"טלפון",target_label:"מספר, איש קשר או כינוי",
 target_ph:"‎+972 50 000 0000",topic_label:"נושא / תדריך שיחה",topic_ph:"לסגור שולחן לשניים, שישי ב-20:00",pizza:"פיצה",hotel:"מלון",support:"תמיכה",
 consent:"הרשאת טלפון במכשיר",granted:"ניתנה",denied:"לא ניתנה",start_as:"התחל שיחה כ",ai_badge:"פרסונת AI",ready:"מוכן",dial:"התחל שיחה",framing:"מסגור",scene:"סצנה",
 f_face:"פנים",f_shoulders:"כתפיים",f_medium:"בינוני",f_full:"גוף מלא",s_studio:"אולפן",s_tv:"חדשות",s_golf:"גולף",s_mars:"מאדים",
 whisper_ph:"לחש לבוט - רק הבוט שומע",whispered:"נלחש - רק הבוט שומע",chat_ph:"כתוב הודעה",end:"סיום",report_title:"סיכום שיחה",replay:"השמע סיכום",done:"סיום",
 r1:"שולחן לשניים אושר, שישי ב-20:00",r2:"סה״כ 148 ₪, תשלום בהגעה",r_only:"שולחן לשניים אושר, שישי ב-20:00 - 148 ₪",
 settings:"הגדרות",video_quality:"איכות וידאו",orientation:"כיוון מסך",aura_fx:"אפקט הילת קול חיה",ambient:"סאונד אווירה",ui_sounds:"צלילי ממשק",summary:"סיכום אחרי שיחה",
 ultra_short:"קצר במיוחד",two_bullets:"2 נקודות",hd:"HD",ultra:"אולטרה",auto:"אוטו",portrait:"אנכי",landscape:"אופקי",lang_set:"שפה",
 bot1:"היי, אני עוזר AI שמתקשר בשבילך. מה לסגור?",bot2:"הבנתי. אשמור על קצר ואאשר את הפרטים.",
 cap1:"שלום, אני עוזר AI שמתקשר בשם לקוח.",cap2:"שולחן לשניים ביום שישי ב-8 בערב, אפשר?",cap3:"מעולה, ומה הסכום הכולל?",
 sub_consent:"שיחות רק בהסכמתך המפורשת",sub_aura:"טבעת תגובתית סביב הדמות",sub_amb:"אווירת רקע עדינה"},
es:{tagline:"Llamadas reales. Presencia real.",chat:"Chat",voice:"Voz",video:"Vídeo",home_hint:"Elige cómo conectar",choose_char:"Elige personaje",custom_tile:"Personaje y voz a medida",
 photoreal:"Fotorrealista",stylized:"Estilizado", robot:"Robot",alien:"Alienígena",animal:"Animal",custom_short:"A medida",sort_used:"Más usados",sort_recent:"Recientes",sort_popular:"Populares",sort_newest:"Más nuevos",synthetic_note:"Todos los personajes son personas de IA sintéticas. Siempre se identifican como IA.",designer_title:"Personaje y voz a medida",
 gender:"Género",female:"Mujer",male:"Hombre",age:"Edad",style:"Estilo",accent:"Acento",language:"Idioma",tone:"Tono",preview_voice:"Probar aura de voz",use_char:"Usar este personaje",
 warm:"Cálido",executive:"Ejecutivo",casual:"Casual",playful:"Divertido",neutral:"Neutro",us:"EE. UU.",uk:"Reino Unido",israeli:"Israelí",french:"Francés",hebrew:"Hebreo",english:"Inglés",spanish:"Español",
 soft:"Suave",balanced:"Equilibrado",bold:"Firme",contact_title:"A quién llamar",change:"Cambiar",platform:"Plataforma",any:"Cualquiera",phone:"Teléfono",target_label:"Número, contacto o usuario",
 target_ph:"+34 600 000 000",topic_label:"Tema / resumen de la llamada",topic_ph:"Reservar mesa para dos, viernes 20:00",pizza:"Pizza",hotel:"Hotel",support:"Soporte",
 consent:"Permiso de teléfono del dispositivo",granted:"Concedido",denied:"No concedido",start_as:"Iniciar sesión como",ai_badge:"Persona IA",ready:"Listo",dial:"Iniciar llamada",framing:"Encuadre",scene:"Escena",
 f_face:"Rostro",f_shoulders:"Hombros",f_medium:"Medio",f_full:"Cuerpo entero",s_studio:"Estudio",s_tv:"Noticias",s_golf:"Golf",s_mars:"Marte",
 whisper_ph:"Susurra al bot - solo el bot oye",whispered:"Susurrado - solo el bot oye",chat_ph:"Escribe un mensaje",end:"Fin",report_title:"Resumen de llamada",replay:"Repetir resumen",done:"Listo",
 r1:"Mesa para 2 confirmada, viernes 20:00",r2:"Total 148 NIS, pago al llegar",r_only:"Mesa para 2 confirmada, viernes 20:00 - 148 NIS",
 settings:"Ajustes",video_quality:"Calidad de vídeo",orientation:"Orientación",aura_fx:"Efecto aura de voz",ambient:"Sonido ambiente",ui_sounds:"Sonidos de interfaz",summary:"Resumen tras la llamada",
 ultra_short:"Ultracorto",two_bullets:"2 puntos",hd:"HD",ultra:"Ultra",auto:"Auto",portrait:"Vertical",landscape:"Horizontal",lang_set:"Idioma",
 bot1:"Hola, soy un asistente de IA llamando por ti. ¿Qué cierro?",bot2:"Entendido. Seré breve y confirmaré los detalles.",
 cap1:"Hola, soy un asistente de IA llamando en nombre de un cliente.",cap2:"¿Mesa para dos este viernes a las 8 de la noche?",cap3:"Perfecto, ¿y cuál es el total?",
 sub_consent:"Llamadas solo con tu consentimiento explícito",sub_aura:"Anillo reactivo alrededor del personaje",sub_amb:"Ambiente suave de fondo"},
fr:{tagline:"Vrais appels. Vraie présence.",chat:"Chat",voice:"Voix",video:"Vidéo",home_hint:"Choisissez comment vous connecter",choose_char:"Choisir un personnage",custom_tile:"Personnage et voix sur mesure",
 photoreal:"Photoréaliste",stylized:"Stylisé", robot:"Robot",alien:"Extraterrestre",animal:"Animal",custom_short:"Sur mesure",sort_used:"Plus utilisés",sort_recent:"Récents",sort_popular:"Populaires",sort_newest:"Plus récents",synthetic_note:"Tous les personnages sont des personas IA synthétiques. Ils se présentent toujours comme IA.",designer_title:"Personnage et voix sur mesure",
 gender:"Genre",female:"Femme",male:"Homme",age:"Âge",style:"Style",accent:"Accent",language:"Langue",tone:"Ton",preview_voice:"Aperçu aura vocale",use_char:"Utiliser ce personnage",
 warm:"Chaleureux",executive:"Exécutif",casual:"Décontracté",playful:"Enjoué",neutral:"Neutre",us:"US",uk:"UK",israeli:"Israélien",french:"Français",hebrew:"Hébreu",english:"Anglais",spanish:"Espagnol",
 soft:"Doux",balanced:"Équilibré",bold:"Affirmé",contact_title:"Qui appeler",change:"Changer",platform:"Plateforme",any:"Tous",phone:"Téléphone",target_label:"Numéro, contact ou pseudo",
 target_ph:"+33 6 00 00 00 00",topic_label:"Sujet / brief d'appel",topic_ph:"Réserver une table pour deux, vendredi 20h00",pizza:"Pizza",hotel:"Hôtel",support:"Support",
 consent:"Autorisation téléphone de l'appareil",granted:"Accordée",denied:"Non accordée",start_as:"Démarrer en mode",ai_badge:"Persona IA",ready:"Prêt",dial:"Lancer l'appel",framing:"Cadrage",scene:"Scène",
 f_face:"Visage",f_shoulders:"Épaules",f_medium:"Moyen",f_full:"Plein pied",s_studio:"Studio",s_tv:"JT",s_golf:"Golf",s_mars:"Mars",
 whisper_ph:"Chuchote au bot - lui seul entend",whispered:"Chuchoté - seul le bot entend",chat_ph:"Écrire un message",end:"Fin",report_title:"Résumé d'appel",replay:"Réécouter",done:"Terminé",
 r1:"Table pour 2 confirmée, vendredi 20h00",r2:"Total 148 NIS, paiement sur place",r_only:"Table pour 2 confirmée, vendredi 20h00 - 148 NIS",
 settings:"Réglages",video_quality:"Qualité vidéo",orientation:"Orientation",aura_fx:"Effet aura vocale",ambient:"Son d'ambiance",ui_sounds:"Sons d'interface",summary:"Résumé après appel",
 ultra_short:"Ultra-court",two_bullets:"2 points",hd:"HD",ultra:"Ultra",auto:"Auto",portrait:"Portrait",landscape:"Paysage",lang_set:"Langue",
 bot1:"Bonjour, je suis un assistant IA qui appelle pour vous. Que dois-je régler ?",bot2:"Compris. Je reste bref et je confirme les détails.",
 cap1:"Bonjour, je suis un assistant IA qui appelle pour un client.",cap2:"Une table pour deux vendredi à 20h, est-ce possible ?",cap3:"Parfait, et quel est le total ?",
 sub_consent:"Appels uniquement avec votre consentement explicite",sub_aura:"Anneau réactif autour du personnage",sub_amb:"Ambiance douce en fond"}
};
const LANGS={en:'EN',he:'HE',es:'ES',fr:'FR'};
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const t=k=>(T[S.lang]&&T[S.lang][k])||T.en[k]||k;

/* ================= icons ================= */
const ST='fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
const IC={
globe:`<svg viewBox="0 0 24 24" ${ST} stroke="currentColor"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg>`,
gear:`<svg viewBox="0 0 24 24" ${ST}><circle cx="12" cy="12" r="3.2"/><path d="M19.4 14.5a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h0a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v0a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/></svg>`,
home:`<svg viewBox="0 0 24 24" ${ST}><path d="M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5.5h4V20"/></svg>`,
back:`<svg viewBox="0 0 24 24" ${ST}><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>`,
chat:`<svg viewBox="0 0 24 24" ${ST}><path d="M4 5.5h16a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1h-8l-4.5 3.5V17H4a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1z"/><path d="M7.5 10h9M7.5 13h5.5"/></svg>`,
voice:`<svg viewBox="0 0 24 24" ${ST}><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7"/><path d="M2.5 10v3M21.5 10v3" opacity=".6"/></svg>`,
video:`<svg viewBox="0 0 24 24" ${ST}><rect x="3" y="6.5" width="12.5" height="11" rx="2.5"/><path d="m15.5 11 5-3v8l-5-3z"/><circle cx="7.5" cy="10.5" r=".8" fill="currentColor"/></svg>`,
plus:`<svg viewBox="0 0 24 24" fill="none" stroke-width="2.6" stroke-linecap="round"><path d="M12 4.5v15M4.5 12h15"/></svg>`,
sort:`<svg viewBox="0 0 24 24" ${ST}><path d="M4 7h16M7 12h10M10 17h4"/></svg>`,
chev:`<svg viewBox="0 0 24 24" ${ST}><path d="m6.5 9.5 5.5 5.5 5.5-5.5"/></svg>`,
phone:`<svg viewBox="0 0 24 24" ${ST}><path d="M5 4h3.5l1.8 4.6-2.3 1.5a11 11 0 0 0 5.4 5.4l1.5-2.3L19.5 15v3.5a1.5 1.5 0 0 1-1.6 1.5A15.5 15.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z"/></svg>`,
send:`<svg viewBox="0 0 24 24" ${ST}><path d="M4 12 20 4l-5 16-3-6.5z"/><path d="m12 13.5 8-9.5"/></svg>`,
lock:`<svg viewBox="0 0 24 24" ${ST}><rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>`,
shield:`<svg viewBox="0 0 24 24" ${ST}><path d="M12 3 5 6v5.5c0 4.3 2.9 7.8 7 9.5 4.1-1.7 7-5.2 7-9.5V6z"/><path d="m8.8 12 2.3 2.3 4.2-4.6"/></svg>`,
close:`<svg viewBox="0 0 24 24" ${ST}><path d="M6 6l12 12M18 6 6 18"/></svg>`,
check:`<svg viewBox="0 0 24 24" ${ST}><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>`,
play:`<svg viewBox="0 0 24 24" ${ST}><path d="M8 5.5v13l11-6.5z"/></svg>`,
wave:`<svg viewBox="0 0 24 24" ${ST}><path d="M3 12h2M7 8v8M11 4v16M15 8v8M19 10v4M21.5 12H21"/></svg>`,
mic:`<svg viewBox="0 0 24 24" ${ST}><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>`,
smile:`<svg viewBox="0 0 24 24" ${ST}><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/></svg>`,
sliders:`<svg viewBox="0 0 24 24" ${ST}><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>`,
hangup:`<svg viewBox="0 0 24 24" ${ST}><path d="M3 14.5c5-4.7 13-4.7 18 0l-2 2.6-3.6-1.3.1-2.4c-2-.7-4-.7-6 0l.1 2.4L5 17.1z"/></svg>`
};
const ORB={
heart:`<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.800-8 11-8 11z"/></svg>`,
fire:`<svg viewBox="0 0 24 24"><path d="M12 2.500c.5 3-1.500 4.500-3 6.500-1.500 2-2 3.500-1 5.500-1.500-.500-2.500-2-2.500-3.500C3.500 13 3 15 4 17c1.500 3 4.500 4.500 8 4.500s6.500-2.500 7-6.500c.4-3-1-5.500-3-7.500.2 2-.8 3-2 3.500.8-3-.5-6-2-8.500z"/></svg>`,
star:`<svg viewBox="0 0 24 24"><path d="m12 2 2.800 6.200 6.700.7-5 4.500 1.500 6.600L12 16.600 6 20l1.500-6.600-5-4.500 6.700-.7z"/></svg>`,
bolt:`<svg viewBox="0 0 24 24"><path d="M13.500 2 4.500 13.500H11L9.500 22l10-12.500H13z"/></svg>`,
smile:`<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M7.500 14a5 5 0 0 0 9 0z" fill="#3a1a8a" opacity=".85"/><circle cx="8.800" cy="9.500" r="1.400" fill="#3a1a8a"/><circle cx="15.200" cy="9.500" r="1.400" fill="#3a1a8a"/></svg>`
};
const REACTS=[['heart','o-heart'],['fire','o-fire'],['star','o-star'],['bolt','o-bolt'],['smile','o-smile']];

/* ================= state ================= */
const DAY=86400000;
/* roster: Nova & Orion stay hyper-real photos; the rest are original stylized personas (assets/chars/*).
   use/pop/recent are seed values; live counts & timestamps persist in localStorage. */
const CHARS=[
 {id:'nova',name:'Nova',g:'female',age:'30s',style:'warm',kind:'photoreal',img:'avatar-female',real:true,pos:'50% 12%',use:48,pop:9100,ago:0.2,born:1},
 {id:'orion',name:'Orion',g:'male',age:'40s',style:'executive',kind:'photoreal',img:'avatar-male',real:true,pos:'50% 12%',use:41,pop:9600,ago:1.1,born:2},
 {id:'luna',name:'Luna',g:'female',age:'20s',style:'playful',kind:'stylized',img:'chars/luna',pos:'50% 30%',use:33,pop:7400,ago:3.4,born:3},
 {id:'atlas',name:'Atlas',g:'male',age:'50s',style:'executive',kind:'stylized',img:'chars/atlas',pos:'50% 28%',use:27,pop:8200,ago:0.6,born:4},
 {id:'vex',name:'Vex',g:null,age:'',style:'neutral',kind:'robot',img:'chars/vex',pos:'50% 30%',use:22,pop:8800,ago:5.2,born:5},
 {id:'aria',name:'Aria',g:'female',age:'30s',style:'casual',kind:'stylized',img:'chars/aria',pos:'50% 30%',use:19,pop:6900,ago:2.0,born:6},
 {id:'zara',name:'Zara',g:null,age:'',style:'soft',kind:'alien',img:'chars/zara',pos:'50% 32%',use:16,pop:6100,ago:8.0,born:7},
 {id:'kai',name:'Kai',g:'male',age:'20s',style:'casual',kind:'stylized',img:'chars/kai',pos:'50% 30%',use:14,pop:7700,ago:0.9,born:8},
 {id:'sable',name:'Sable',g:null,age:'',style:'executive',kind:'animal',img:'chars/sable',pos:'50% 34%',use:11,pop:9300,ago:4.1,born:9},
 {id:'lyra',name:'Lyra',g:null,age:'',style:'warm',kind:'robot',img:'chars/lyra',pos:'50% 30%',use:9,pop:6600,ago:6.5,born:10},
 {id:'mira',name:'Mira',g:'female',age:'30s',style:'casual',kind:'stylized',img:'chars/mira',pos:'50% 30%',use:7,pop:5800,ago:12.0,born:11},
 {id:'nyx',name:'Nyx',g:null,age:'',style:'neutral',kind:'alien',img:'chars/nyx',pos:'50% 32%',use:5,pop:8400,ago:1.6,born:12},
 {id:'ruki',name:'Ruki',g:null,age:'',style:'playful',kind:'animal',img:'chars/ruki',pos:'50% 36%',use:3,pop:7200,ago:9.3,born:13},
 {id:'sol',name:'Sol',g:'male',age:'60s',style:'warm',kind:'stylized',img:'chars/sol',pos:'50% 30%',use:2,pop:5200,ago:15.0,born:14}
].map(c=>Object.assign({flip:false,filter:'none',tint:null,size:'cover',accent:'neutral',lang:'english',tone:'balanced'},c));
const DEF={lang:'en',quality:'hd',orient:'auto',aura:true,ambient:true,ui:true,consent:true,summary:'ultra',mode:'video'};
let S=Object.assign({},DEF);
try{const sv=JSON.parse(localStorage.getItem('xcall_settings')||'{}');Object.assign(S,sv);const l=localStorage.getItem('xcall_lang');if(l&&T[l])S.lang=l;}catch(e){}
const save=()=>{try{localStorage.setItem('xcall_settings',JSON.stringify(S));localStorage.setItem('xcall_lang',S.lang)}catch(e){}};
let cur=CHARS[0], custom={g:'female',age:'30s',style:'warm',accent:'neutral',clang:'english',tone:'balanced'};
let platform='phone', framing='shoulders', scene='studio', hist=['home'], active='home', callState='idle';

/* ================= audio ================= */
let ac=null, master=null, ambNodes=null;
function ctx(){ if(!ac){const A=window.AudioContext||window.webkitAudioContext; if(!A)return null; ac=new A(); master=ac.createGain(); master.gain.value=.9; master.connect(ac.destination);} if(ac.state==='suspended')ac.resume(); return ac;}
function tone(f,d=.12,type='sine',v=.07,when=0,slide=0){ if(!S.ui)return; const a=ctx(); if(!a)return; const o=a.createOscillator(),g=a.createGain(); const n=a.currentTime+when;
  o.type=type;o.frequency.setValueAtTime(f,n); if(slide)o.frequency.exponentialRampToValueAtTime(f*slide,n+d); g.gain.setValueAtTime(0,n); g.gain.linearRampToValueAtTime(v,n+.008); g.gain.exponentialRampToValueAtTime(.0001,n+d);
  o.connect(g);g.connect(master);o.start(n);o.stop(n+d+.02);}
const sfx={click:()=>{tone(1250,.06,'triangle',.06,0,.7);tone(620,.08,'sine',.04)},
 chime:()=>{[784,988,1319].forEach((f,i)=>tone(f,.5,'sine',.05,i*.09))},
 open:()=>{tone(420,.16,'sine',.05,0,1.6);tone(840,.2,'sine',.03,.04)},
 pop:()=>{tone(520,.12,'sine',.07,0,2.2)},
 end:()=>{tone(520,.25,'sine',.06,0,.6);tone(390,.35,'sine',.05,.12,.6)},
 ring:()=>{[0,.45].forEach(w=>{tone(880,.3,'sine',.04,w);tone(1100,.3,'sine',.03,w)})}};
function ambient(on){ const a=ctx(); if(!a)return;
  if(on&&!ambNodes&&S.ambient){ const g=a.createGain(); g.gain.value=0; g.connect(master); g.gain.linearRampToValueAtTime(.05,a.currentTime+3);
    const oscs=[110,164.8,220,277.2].map((f,i)=>{const o=a.createOscillator();o.type=i%2?'sine':'triangle';o.frequency.value=f;o.detune.value=(i-1.5)*6;
      const lg=a.createGain();lg.gain.value=.25;const l=a.createOscillator();l.frequency.value=.05+i*.03;const lga=a.createGain();lga.gain.value=.2;l.connect(lga);lga.connect(lg.gain);l.start();
      o.connect(lg);lg.connect(g);o.start();return [o,l]});
    const buf=a.createBuffer(1,a.sampleRate*2,a.sampleRate),d=buf.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){b=(b+.02*(Math.random()*2-1))/1.02;d[i]=b*3}
    const ns=a.createBufferSource();ns.buffer=buf;ns.loop=true;const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=500;const ng=a.createGain();ng.gain.value=.9;ns.connect(f);f.connect(ng);ng.connect(g);ns.start();
    ambNodes={g,oscs,ns};
  } else if((!on||!S.ambient)&&ambNodes){ const n=ambNodes;ambNodes=null;n.g.gain.linearRampToValueAtTime(0,a.currentTime+1);setTimeout(()=>{try{n.oscs.forEach(([o,l])=>{o.stop();l.stop()});n.ns.stop();n.g.disconnect()}catch(e){}},1200);} }
let firstGesture=false;
addEventListener('pointerdown',()=>{ if(!firstGesture){firstGesture=true;ctx();ambient(true)} },{once:false});

/* ================= helpers ================= */
const toast=(m)=>{const e=$('#toast');e.textContent=m;e.classList.add('show');clearTimeout(toast._t);toast._t=setTimeout(()=>e.classList.remove('show'),1800)};
function applyIcons(root=document){$$('[data-icon]',root).forEach(e=>{if(!e.dataset.done){e.innerHTML=IC[e.dataset.icon]||'';e.dataset.done=1}})}
function applyLang(){
  const rtl=S.lang==='he'; document.documentElement.lang=S.lang; document.documentElement.dir=rtl?'rtl':'ltr';
  $$('[data-i18n]').forEach(e=>e.textContent=t(e.dataset.i18n));
  $$('[data-i18n-ph]').forEach(e=>e.placeholder=t(e.dataset.i18nPh));
  $('#langCode').textContent=LANGS[S.lang];
  $$('#langMenu button').forEach(b=>b.classList.toggle('on',b.dataset.lang===S.lang));
  buildChars();buildSort();buildDesigner();buildPlatforms();buildTray();buildSettings();updateBadge();updateLiveTexts();
}
function layout(){ const land=S.orient==='landscape'||(S.orient==='auto'&&innerWidth>innerHeight); document.documentElement.classList.toggle('land',land); sizeAura(); fitChars(); }
addEventListener('resize',layout);addEventListener('orientationchange',()=>setTimeout(layout,200));

/* ================= navigation ================= */
function go(name,push=true,from=active){
  if(name===active)return;
  $$('.screen').forEach(s=>s.classList.toggle('active',s.dataset.screen===name));
  if(active==='live'&&name!=='settings')stopCall(true);
  if(push)hist.push(name);
  active=name;
  if(name==='live'&&from!=='settings')enterLive();
  if(name==='settings'){}
  if(name==='chars')requestAnimationFrame(fitChars);
  sfx.open();
}
function back(){ if(hist.length>1){hist.pop();} const prev=hist[hist.length-1]||'home'; go(prev,false); }
function home(){hist=['home'];go('home',false);}
document.addEventListener('click',e=>{
  const g=e.target.closest('[data-goto]'); if(g){ if(active!=='settings'){hist.push('settings');go('settings',false)} sfx.click(); return;}
  if(e.target.closest('[data-home]')){sfx.click();home();return}
  if(e.target.closest('[data-back]')){sfx.click();back();return}
});
$('#settingsClose').onclick=()=>{sfx.click();back()};

/* lang menu */
$('#langBtn').onclick=e=>{e.stopPropagation();$('#langMenu').classList.toggle('open');sfx.click()};
document.addEventListener('click',e=>{if(!e.target.closest('.lang-wrap'))$('#langMenu').classList.remove('open')});
$$('#langMenu button').forEach(b=>b.onclick=()=>{setLang(b.dataset.lang);$('#langMenu').classList.remove('open')});
function setLang(l){S.lang=l;save();applyLang();sfx.chime()}

/* home & contact mode buttons */
function setMode(m){S.mode=m;save();$$('#contactModes .mode-btn').forEach(b=>b.classList.toggle('sel',b.dataset.mode===m))}
$$('#homeModes .mode-btn').forEach(b=>b.onclick=()=>{setMode(b.dataset.mode);sfx.chime();hist=['home'];go('chars')});
$$('#contactModes .mode-btn').forEach(b=>b.onclick=()=>{setMode(b.dataset.mode);sfx.chime();go('live')});

/* ================= character grid ================= */
function portrait(c){return `./assets/${c.img}.jpg`}
const lsGet=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
/* custom characters created in the designer (persist, join the roster & every sort) */
let CUSTOMS=lsGet('xcall_custom_chars',[]); if(!Array.isArray(CUSTOMS))CUSTOMS=[];
const allChars=()=>CHARS.concat(CUSTOMS);
const findChar=id=>allChars().find(c=>c.id===id);
/* usage counts + last-used timestamps */
let USAGE=lsGet('xcall_char_usage',null), LAST=lsGet('xcall_char_recent',null);
const NOW0=Date.now();
if(!USAGE||typeof USAGE!=='object'){USAGE={};CHARS.forEach(c=>USAGE[c.id]=c.use);lsSet('xcall_char_usage',USAGE)}
if(!LAST||typeof LAST!=='object'){LAST={};CHARS.forEach(c=>LAST[c.id]=NOW0-c.ago*DAY);lsSet('xcall_char_recent',LAST)}
const SORTS=['used','recent','popular','newest'];
let SORT=(()=>{try{const v=localStorage.getItem('xcall_char_sort');return SORTS.includes(v)?v:'used'}catch(e){return 'used'}})();
function bump(c,launch){ if(!c||!c.id)return; USAGE[c.id]=(USAGE[c.id]||0)+(launch?1:1); LAST[c.id]=Date.now(); lsSet('xcall_char_usage',USAGE); lsSet('xcall_char_recent',LAST); }
function sortedChars(){
  const L=allChars(), idx=new Map(L.map((c,i)=>[c,i]));
  const born=c=>c.born||0, use=c=>USAGE[c.id]||0, last=c=>LAST[c.id]||0, pop=c=>c.pop||0;
  const cmp={
    used:(a,b)=>use(b)-use(a)||last(b)-last(a)||idx.get(a)-idx.get(b),
    recent:(a,b)=>last(b)-last(a)||use(b)-use(a)||idx.get(a)-idx.get(b),
    popular:(a,b)=>pop(b)-pop(a)||use(b)-use(a)||idx.get(a)-idx.get(b),
    newest:(a,b)=>born(b)-born(a)||idx.get(b)-idx.get(a)
  }[SORT]||null;
  return L.slice().sort(cmp);
}
function tagOf(c){return c.custom?t('custom_short'):c.real?t('photoreal'):t(c.kind||'stylized')}
function buildChars(){
  const grid=$('#charGrid'); grid.innerHTML='';
  const ct=document.createElement('button'); ct.className='tile custom'; ct.dataset.id='plus'; ct.innerHTML=`<span class="plus">${IC.plus}</span><span class="nm sheen">${t('custom_tile')}</span>`;
  ct.onclick=()=>{sfx.open();openDesigner(true)}; grid.appendChild(ct);
  sortedChars().forEach(c=>{
    const b=document.createElement('button'); b.className='tile kind-'+(c.kind||'stylized')+(c.id===cur.id?' sel':''); b.dataset.id=c.id;
    const flip=c.flip?'transform:scaleX(-1);':'';
    b.innerHTML=`<div class="ph" style="background-image:url(${portrait(c)});background-size:${c.size||'cover'};background-position:${c.pos};${flip}filter:${c.filter||'none'}"></div>`+
     (c.tint?`<div class="tint" style="background:${c.tint}"></div>`:'')+`<div class="shade"></div><span class="tag">${tagOf(c)}</span>`+
     `<div class="info"><span class="nm sheen">${c.custom?t('custom_short')+(c.n>1?' '+c.n:''):c.name}</span><span class="ds">${descOf(c)}</span></div>`;
    b.onclick=()=>{cur=c;bump(c,false);$$('.tile',grid).forEach(x=>x.classList.toggle('sel',x===b));sfx.chime();setTimeout(()=>{go('contact')},260)};
    grid.appendChild(b);
  });
  fitChars();
}
function descOf(c){return [c.g?t(c.g):t(c.kind||'stylized'),c.age,t(c.style)].filter(Boolean).join(' - ')}

/* sort pill */
function buildSort(){
  $('#sortLabel').textContent=t('sort_'+SORT);
  const m=$('#sortMenu'); m.innerHTML='';
  SORTS.forEach(k=>{const b=document.createElement('button');b.setAttribute('role','option');b.dataset.sort=k;b.className=k===SORT?'on':'';b.setAttribute('aria-selected',k===SORT);
    b.innerHTML=`<span>${t('sort_'+k)}</span><span class="ck">${IC.check}</span>`;
    b.onclick=e=>{e.stopPropagation();SORT=k;try{localStorage.setItem('xcall_char_sort',k)}catch(err){};buildSort();closeSort();buildChars();$('#charsScroll').scrollTop=0;sfx.click()};
    m.appendChild(b)});
}
function closeSort(){$('#sortMenu').classList.remove('open');$('#sortBtn').setAttribute('aria-expanded','false')}
$('#sortBtn').onclick=e=>{e.stopPropagation();const o=!$('#sortMenu').classList.contains('open');$('#sortMenu').classList.toggle('open',o);$('#sortBtn').setAttribute('aria-expanded',o);sfx.click()};
document.addEventListener('click',e=>{if(!e.target.closest('.sort-wrap'))closeSort()});
/* size tiles so the bottom visible row is always ~28% cut off (scroll cue), independent of title height/language */
function fitChars(){
  const ti=$('#chars .page-title'); if(ti){ti.classList.remove('long'); if(ti.scrollWidth>ti.clientWidth+1||ti.getBoundingClientRect().height> (document.documentElement.classList.contains('land')?30:36)) ti.classList.add('long');}
  const sc=$('#charsScroll'), grid=$('#charGrid'); if(!sc||!grid)return;
  const land=document.documentElement.classList.contains('land');
  const cols=land?4:2, fullRows=land?1:3, peek=land?.66:.72;
  const gap=parseFloat(getComputedStyle(grid).rowGap)||14;
  const top=grid.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop;
  const avail=sc.clientHeight - top;
  let h=(avail - fullRows*gap)/(fullRows+peek);
  const w=(grid.clientWidth - gap*(cols-1))/cols;
  h=Math.max(w*.8, Math.min(h, w*1.25));
  grid.style.setProperty('--tile-h', Math.round(h)+'px');
  updateFade();
}
/* bottom fade hides once the roster is scrolled to the end */
function updateFade(){const sc=$('#charsScroll'),f=$('.chars-fade');if(!sc||!f)return;f.classList.toggle('end',sc.scrollTop+sc.clientHeight>=sc.scrollHeight-6)}
$('#charsScroll').addEventListener('scroll',updateFade,{passive:true});
addEventListener('resize',()=>setTimeout(updateFade,250));

/* designer */
const OPTS={gender:['female','male'],age:['20s','30s','40s','50s'],style:['warm','executive','casual','playful'],accent:['neutral','us','uk','israeli','french'],clang:['hebrew','english','spanish','french'],tone:['soft','balanced','bold']};
const KEYMAP={gender:'g'};
function buildDesigner(){
  $$('#designer .seg').forEach(seg=>{const k=seg.dataset.group; seg.innerHTML='';
    OPTS[k].forEach(v=>{const b=document.createElement('button');const label=(k==='age')?v:t(v);b.textContent=label;b.dataset.v=v;
      if(custom[KEYMAP[k]||k]===v)b.classList.add('on');
      b.onclick=()=>{custom[KEYMAP[k]||k]=v;$$('button',seg).forEach(x=>x.classList.toggle('on',x===b));sfx.click()};seg.appendChild(b)})});
}
function openDesigner(o){$('#designer').classList.toggle('open',o);$('#designerBackdrop').classList.toggle('open',o)}
$('#designerClose').onclick=()=>{sfx.click();openDesigner(false)};
$('#designerBackdrop').onclick=()=>openDesigner(false);
$('#previewVoice').onclick=()=>{sfx.chime();toast(t('preview_voice')+' - '+custom.accent.toUpperCase());pulseAura(2600)};
$('#useCustom').onclick=()=>{
  const g=custom.g;const base=CHARS.find(c=>c.g===g&&c.real);
  const hue={warm:'sepia(.25) saturate(1.2)',executive:'contrast(1.1) saturate(.85)',casual:'none',playful:'saturate(1.4) hue-rotate(-10deg)'}[custom.style];
  const sig=[g,custom.age,custom.style,custom.accent,custom.clang,custom.tone].join('|');
  let c=CUSTOMS.find(x=>x.sig===sig);
  if(!c){ const n=CUSTOMS.length+1; c=Object.assign({},base,{id:'custom_'+Date.now().toString(36),custom:true,n,sig,kind:'custom',name:'Custom',age:custom.age,style:custom.style,accent:custom.accent,lang:custom.clang,tone:custom.tone,filter:hue,flip:false,real:true,pos:'50% 12%',born:Date.now(),pop:5000});
    CUSTOMS.push(c); lsSet('xcall_custom_chars',CUSTOMS); }
  cur=c; bump(c,false); sfx.chime();openDesigner(false);buildChars();setTimeout(()=>go('contact'),220)};

/* ================= contact ================= */
const PLATFORMS=['phone','xchat','telegram','signal','any'];
function platLabel(p){return p==='xchat'?'X Chat':p==='telegram'?'Telegram':p==='signal'?'Signal':t(p)}
const PH={phone:'target_ph',xchat:null,telegram:null,signal:'target_ph',any:null};
function buildPlatforms(){
  const seg=$('#platforms');seg.innerHTML='';
  PLATFORMS.forEach(p=>{const b=document.createElement('button');b.textContent=platLabel(p);if(p===platform)b.classList.add('on');
    b.onclick=()=>{platform=p;$$('button',seg).forEach(x=>x.classList.toggle('on',x===b));const inp=$('#target');
      inp.placeholder=(p==='phone'||p==='signal')?t('target_ph'):(p==='any'?t('target_ph'):'@handle');inp.inputMode=(p==='phone'||p==='signal')?'tel':'text';sfx.click()};seg.appendChild(b)});
}
function updateBadge(){
  const av=$('#badgeAv'); av.style.backgroundImage=`url(${portrait(cur)})`; av.style.filter=cur.filter||'none';av.style.backgroundSize=cur.custom?'cover':(cur.size==='cover'?'cover':cur.size);av.style.backgroundPosition=cur.pos;
  av.style.transform=cur.flip?'scaleX(-1)':'none';
  $('#badgeName').textContent=cur.custom?t('custom_short')+(cur.n>1?' '+cur.n:''):cur.name;$('#badgeMeta').textContent=descOf(cur)+' - '+t(cur.lang);
}
$('#badgeChange').onclick=()=>{sfx.click();back()};
const PRESETS={pizza:['+1 555 010 0142','Order a large margherita pizza for delivery in 30 minutes'],hotel:['+1 555 010 0177','Ask for a double room for 2 nights and the final price'],support:['+1 555 010 0100','Ask support about my open ticket and the next step']};
$$('#presets .chip').forEach(c=>c.onclick=()=>{const p=PRESETS[c.dataset.preset];$('#target').value=p[0];$('#topic').value=p[1];platform='phone';buildPlatforms();sfx.pop()});
$('#consentPill').onclick=()=>{S.consent=!S.consent;save();renderConsent();sfx.click()};
function renderConsent(){const p=$('#consentPill');p.setAttribute('aria-pressed',S.consent);$('#consentState').textContent=S.consent?t('granted'):t('denied');buildSettings()}

/* ================= settings ================= */
function buildSettings(){
  const L=$('#settingsList'); if(!L)return; L.innerHTML='';
  const seg=(title,key,opts,wide)=>{const r=document.createElement('div');r.className='row glass'+(wide?' wide':'');r.innerHTML=`<div class="ttl">${title}</div>`;const sg=document.createElement('div');sg.className='seg';
    opts.forEach(([v,lab])=>{const b=document.createElement('button');b.textContent=lab;if(S[key]===v)b.classList.add('on');b.onclick=()=>{S[key]=v;save();$$('button',sg).forEach(x=>x.classList.toggle('on',x===b));sfx.click();if(key==='orient')layout();if(key==='lang')setLang(v)};sg.appendChild(b)});r.appendChild(sg);L.appendChild(r)};
  const tog=(title,sub,key,cb)=>{const r=document.createElement('button');r.className='row line glass';r.innerHTML=`<div style="text-align:start"><div class="ttl">${title}</div><div class="sub">${sub}</div></div><span class="toggle${S[key]?' on':''}"></span>`;
    r.onclick=()=>{S[key]=!S[key];save();$('.toggle',r).classList.toggle('on',S[key]);sfx.click();cb&&cb()};L.appendChild(r)};
  seg(t('lang_set'),'lang',[['en','English'],['he','עברית'],['es','Español'],['fr','Français']],true);
  seg(t('video_quality'),'quality',[['hd',t('hd')],['ultra',t('ultra')]]);
  seg(t('orientation'),'orient',[['auto',t('auto')],['portrait',t('portrait')],['landscape',t('landscape')]]);
  tog(t('aura_fx'),t('sub_aura'),'aura');
  tog(t('ambient'),t('sub_amb'),'ambient',()=>ambient(true));
  tog(t('ui_sounds'),'','ui');
  tog(t('consent'),t('sub_consent'),'consent',renderConsent);
  seg(t('summary'),'summary',[['ultra',t('ultra_short')],['two',t('two_bullets')]],true);
}

/* ================= live ================= */
const stage=$('#stage'), avatarImg=$('#avatarImg');
let timerI=null, secs=0, speaking=false, energy=0, target=0, rafId=0, burstCount=0;
function buildTray(){
  const mk=(id,items,getter,setter,pre)=>{const el=$(id);el.innerHTML='';items.forEach(v=>{const b=document.createElement('button');b.textContent=t(pre+v);if(getter()===v)b.classList.add('on');
    b.onclick=()=>{setter(v);$$('button',el).forEach(x=>x.classList.toggle('on',x===b));sfx.click()};el.appendChild(b)})};
  mk('#framingPills',['face','shoulders','medium','full'],()=>framing,v=>{framing=v;stage.dataset.fr=v},'f_');
  mk('#scenePills',['studio','tv','golf','mars'],()=>scene,v=>{scene=v;stage.dataset.scene=v;updateLiveTexts()},'s_');
  const rb=$('#reactBar'); if(!rb.children.length){REACTS.forEach(([k,c])=>{const b=document.createElement('button');b.className='orb '+c;b.innerHTML=ORB[k];b.setAttribute('aria-label',k);b.onclick=()=>fireReaction(k,c,b);rb.appendChild(b)})}
}
function updateLiveTexts(){
  $('#liveName').textContent=cur.custom?t('custom_short')+(cur.n>1?' '+cur.n:''):cur.name;
  const m=S.mode; $('#modeTag').textContent=t(m);
  $('#sceneBadge').textContent=t('s_'+scene);
  const tg=$('#target').value.trim(); $('#liveTo').textContent=tg||'-';
}
function enterLive(){
  avatarImg.src=portrait(cur); avatarImg.style.filter=cur.filter||'none';
  avatarImg.style.transform='';avatarImg.parentElement.style.setProperty('--flip',cur.flip?-1:1);
  stage.dataset.fr=framing;stage.dataset.scene=scene;
  updateLiveTexts();
  const isChat=S.mode==='chat';
  stage.classList.add('standby'); callState='standby';
  $('#chatPanel').classList.toggle('open',isChat); $('#ctrlChat').setAttribute('aria-pressed',isChat);
  $('#chatLog').innerHTML=''; $('#timer').textContent='00:00'; $('#caption').classList.remove('show');
  $('#tray').classList.add('show'); $('#ctrlTune').setAttribute('aria-pressed',false);
  layout(); startLoop();
}
function startCall(){
  stage.classList.remove('standby'); callState='live'; secs=0; sfx.ring();
  $('#tray').classList.remove('show');
  clearInterval(timerI); timerI=setInterval(()=>{secs++;$('#timer').textContent=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0')},1000);
  setTimeout(()=>{ if(callState!=='live')return; speaking=true; script(); },900);
  if(S.mode!=='video'){/* voice / chat keep same stage as a presence view */}
  addMsg('bot',t('bot1'));
  if(S.mode==='chat'){$('#chatPanel').classList.add('open')}
  sizeAura();
}
let scriptT=[];
function script(){ const lines=['cap1','cap2','cap3']; scriptT.forEach(clearTimeout);scriptT=[];
  lines.forEach((k,i)=>{scriptT.push(setTimeout(()=>{ if(callState!=='live')return; speaking=true; const c=$('#caption');c.innerHTML=`<span>${t(k)}</span>`;c.classList.add('show'); },i*3600));
    scriptT.push(setTimeout(()=>{ if(callState!=='live')return; speaking=false },i*3600+2400)); });
  scriptT.push(setTimeout(()=>{if(callState==='live')script()},3*3600+600));
}
function stopCall(silent){ clearInterval(timerI); scriptT.forEach(clearTimeout); scriptT=[]; speaking=false; callState='idle'; cancelAnimationFrame(rafId); rafId=0; $('#burstLayer').innerHTML='' }
$('#dialBtn').onclick=()=>{bump(cur,true);startCall()};
$('#ctrlTune').onclick=()=>{const tr=$('#tray');const on=!tr.classList.contains('show');tr.classList.toggle('show',on);$('#ctrlTune').setAttribute('aria-pressed',on);sfx.click()};
$('#ctrlMic').onclick=()=>{const b=$('#ctrlMic');const p=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',p);sfx.click()};
$('#ctrlChat').onclick=()=>{const o=!$('#chatPanel').classList.contains('open');$('#chatPanel').classList.toggle('open',o);$('#ctrlChat').setAttribute('aria-pressed',o);sfx.click();setTimeout(sizeAura,450)};
$('#chatClose').onclick=()=>{$('#chatPanel').classList.remove('open');$('#ctrlChat').setAttribute('aria-pressed',false);sfx.click();setTimeout(sizeAura,450)};
$('#ctrlReact').onclick=()=>{ REACTS.forEach(([k,c],i)=>setTimeout(()=>fireReaction(k,c,$$('#reactBar .orb')[i]),i*90)); };
function addMsg(who,txt){const m=document.createElement('div');m.className='msg '+who;m.textContent=txt;const l=$('#chatLog');l.appendChild(m);l.scrollTop=l.scrollHeight}
$('#chatForm').onsubmit=e=>{e.preventDefault();const i=$('#chatInput');const v=i.value.trim();if(!v)return;addMsg('me',v);i.value='';sfx.pop();setTimeout(()=>{addMsg('bot',t('bot2'));sfx.chime()},900)};
function whisper(){const i=$('#whisperInput');const v=i.value.trim();if(!v)return;i.value='';const w=$('#whisperToast');w.textContent=t('whispered');w.classList.add('show');setTimeout(()=>w.classList.remove('show'),1800);sfx.pop()}
$('#whisperSend').onclick=whisper;$('#whisperInput').addEventListener('keydown',e=>{if(e.key==='Enter')whisper()});

/* reactions: glossy 3D orbs flying up with depth & shadow */
function fireReaction(k,c,srcBtn){
  sfx.pop(); const layer=$('#burstLayer'); const R=stage.getBoundingClientRect();
  const sb=srcBtn?srcBtn.getBoundingClientRect():null; const sx=sb?sb.left-R.left+sb.width/2:R.width/2; const sy=sb?sb.top-R.top:R.height-90;
  const n=7;
  for(let i=0;i<n;i++){
    const el=document.createElement('div'); el.className='fly';
    const size=28+Math.random()*30; el.style.setProperty('--s',size+'px'); el.style.setProperty('--spin',(1.2+Math.random()*1.6)+'s');
    el.innerHTML=`<div class="orb ${c}">${ORB[k]}</div><div class="shadow"></div>`;
    const x0=sx-size/2+(Math.random()-.5)*30, dx=(R.width/2-sx)*.8+(Math.random()-.5)*R.width*.5, rise=Math.max(160,sy*(.55+Math.random()*.35));
    el.style.left=x0+'px'; el.style.bottom=(R.height-sy-size/2)+'px'; layer.appendChild(el);
    const z=-120+Math.random()*260;
    const dur=1900+Math.random()*1100, dl=i*70;
    el.animate([
      {transform:`translate3d(0,0,0) scale(.4)`},
      {transform:`translate3d(${dx}px,${-rise}px,${z}px) scale(${.85+z/700})`}
    ],{duration:dur,delay:dl,easing:'cubic-bezier(.2,.7,.3,1)',fill:'both'});
    el.animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.62},{opacity:0}],{duration:dur,delay:dl,easing:'linear',fill:'both'}).onfinish=()=>el.remove();
  }
  pulseAura(500);
}

/* end call + report */
$('#endBtn').onclick=()=>{ if(callState!=='live'){return} sfx.end(); stopCall(); showReport() };
function showReport(){
  const L=$('#reportList');L.innerHTML='';
  const items=S.summary==='ultra'?[t('r_only')]:[t('r1'),t('r2')]; items.forEach(x=>{const li=document.createElement('li');li.textContent=x;L.appendChild(li)});
  $('#reportModal').classList.add('open');
}
$('#doneBtn').onclick=()=>{$('#reportModal').classList.remove('open');sfx.click();hist=['home'];go('home',false)};
$('#replayBtn').onclick=()=>{sfx.chime();const items=$$('#reportList li').map(l=>l.textContent).join('. ');
  try{if('speechSynthesis' in window){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(items);u.lang={en:'en-US',he:'he-IL',es:'es-ES',fr:'fr-FR'}[S.lang];u.rate=1.02;speechSynthesis.speak(u)}}catch(e){} };

/* ================= aura + micro-motion ================= */
const cv=$('#aura'), g2=cv.getContext('2d'); let W=0,H=0,DPR=1, boost=0;
function sizeAura(){ DPR=Math.min(devicePixelRatio||1,2); const r=stage.getBoundingClientRect(); W=r.width;H=r.height; cv.width=W*DPR;cv.height=H*DPR; }
function pulseAura(ms){boost=ms}
function faceCenter(){ const iw=768,ih=1024; const sc=Math.max(W/iw,H/ih); const dw=iw*sc,dh=ih*sc; const px=.5,py=.12; const ox=(W-dw)*px, oy=(H-dh)*py;
  let x=ox+dw*.5, y=oy+dh*(cur.g==='male'?.34:.36); let r=dw*.26;
  const fr={face:1.5,shoulders:1.14,medium:.96,full:.8}[framing]; // match css transform (origin 50% 38%)
  const oy0=H*.38, ox0=W*.5; const ty={face:.02*H,shoulders:0,medium:0,full:.08*H}[framing];
  x=ox0+(x-ox0)*fr; y=oy0+(y-oy0)*fr+ty; r*=fr; return {x,y,r};
}
function startLoop(){ if(rafId)return; const t0=performance.now(); let last=t0;
  const loop=(now)=>{ rafId=requestAnimationFrame(loop); const dt=Math.min(.05,(now-last)/1000); last=now; const tt=(now-t0)/1000;
    // head drift micro-motion
    const dx=Math.sin(tt*.6)*2.2+Math.sin(tt*1.7)*.8, dy=Math.cos(tt*.45)*1.6, rot=Math.sin(tt*.5)*.35;
    avatarImg.parentElement.style.setProperty('--dx',dx+'px'); avatarImg.style.translate=`${dx}px ${dy}px`; avatarImg.style.rotate=rot+'deg';
    // energy envelope
    if(boost>0){boost-=dt*1000}
    const live=callState==='live'; const want=(speaking||boost>0)?(.45+.35*Math.abs(Math.sin(tt*9.3))*Math.abs(Math.sin(tt*3.1+1))+.2*Math.random()):(live?.12+.05*Math.sin(tt*2):.08+.04*Math.sin(tt*1.4));
    energy+= (want-energy)*Math.min(1,dt*12);
    if(!W)sizeAura(); g2.setTransform(DPR,0,0,DPR,0,0); g2.clearRect(0,0,W,H);
    if(!S.aura)return;
    const f=faceCenter(); const e=energy;
    for(let i=0;i<4;i++){ const p=((tt*.35+i/4)%1); const rad=f.r*(1.18+p*.55+e*.25*(1-p)); const al=(1-p)*(.22+e*.6)*(i===0?1:.8);
      g2.beginPath();g2.ellipse(f.x,f.y,rad,rad*1.12,0,0,Math.PI*2);g2.lineWidth=1.2+e*3*(1-p);g2.strokeStyle=`rgba(${100+i*20},${190-i*10},255,${al})`;g2.shadowColor='rgba(79,216,255,.9)';g2.shadowBlur=16+e*28;g2.stroke(); }
    // main ring with segmented waveform
    const base=f.r*1.14, N=96; g2.shadowBlur=22+e*30; g2.shadowColor='rgba(120,140,255,1)'; g2.lineWidth=2.2+e*2.5;
    const grad=g2.createLinearGradient(f.x-base,f.y-base,f.x+base,f.y+base); grad.addColorStop(0,'rgba(79,216,255,.95)');grad.addColorStop(.5,'rgba(130,120,255,.95)');grad.addColorStop(1,'rgba(190,120,255,.9)'); g2.strokeStyle=grad; g2.beginPath();
    for(let i=0;i<=N;i++){const a=i/N*Math.PI*2; const wob=(Math.sin(a*7+tt*3)+Math.sin(a*13-tt*5)*.6)*e*f.r*.07; const rr=base+wob; const x=f.x+Math.cos(a)*rr, y=f.y+Math.sin(a)*rr*1.12; i?g2.lineTo(x,y):g2.moveTo(x,y)} g2.closePath(); g2.stroke();
    g2.shadowBlur=0;
  }; rafId=requestAnimationFrame(loop);
}

/* ================= init ================= */
applyIcons(); 
// iOS-friendly: no pinch / double-tap zoom
['gesturestart','dblclick'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault()));
buildTray(); applyLang(); renderConsent(); setMode(S.mode); layout();
applyIcons();
// re-run icons for dynamic nodes
new MutationObserver(()=>applyIcons()).observe(document.body,{childList:true,subtree:true});
// test hooks (for local previews)
window.__xcall={go,startCall,fireReaction,S,get cur(){return cur},setCur:c=>{cur=findChar(c)||cur},openDesigner,setFraming:v=>{framing=v;stage.dataset.fr=v},setScene:v=>{scene=v;stage.dataset.scene=v;updateLiveTexts()},hist:()=>hist};
})();
