(() => {
'use strict';
/* =====================================================================
   X-CALL 0.5 - live AI talk with hyper-real characters + real call apps
   ===================================================================== */
const T = {
en:{talk_lang:"Talk language",sub_talk_lang:"What characters speak and hear - 70+ languages",search_lang:"Search 70+ languages",all_langs:"All languages",auto_lang:"Auto - detect by ear",talk_ai:"Talk with AI person",talk_ai_sub:"Live video · any language",live_on:"LIVE",detected:"Speaking",cc_on:"Captions on",cc_off:"Captions off",tap_interrupt:"tap to interrupt",no_match:"No match",tagline:"Real calls. Real presence.",chat:"Chat",voice:"Voice",video:"Video",real_calls:"Real calls",real_calls_sub:"Phone, FaceTime, WhatsApp, X Chat, Teams, Zoom, Meet",
 tab_ai:"AI Characters",tab_real:"Real calls",choose_char:"Choose Character",grid_hint:"Tap a character to start a live talk",new_char:"New Character",
 sort_used:"Most used",sort_recent:"Recent",sort_popular:"Popular",sort_newest:"Newest",photoreal:"Real",robot:"Robot",alien:"Alien",animal:"Animal",custom_short:"Custom",
 synthetic_note:"All characters are synthetic AI personas. They always disclose they are AI.",live_talk:"Live talk",stage_btn:"Stage",
 real_title:"Real calls",quick_label:"Call any number",my_contacts:"My contacts",add_contact:"Add contact",no_contacts:"No contacts yet. Add one and every app that fits lights up.",
 apps_note:"Buttons open the real app on your iPhone. Calls are made by your phone, never faked.",add_info:"Add",need_number:"Type a number first",
 ready:"Ready",talk_now:"Talk now",framing:"Framing",background:"Background",motion:"Motion",m_static:"Static",m_live:"Live",
 f_face:"Close-up",f_shoulders:"Head & shoulders",f_medium:"Medium",
 bg_apartment:"Cozy room",bg_window:"Sunny window",bg_balcony:"Night balcony",bg_cafe:"Coffee shop",bg_studio:"Studio",bg_car:"Night drive",bg_upload:"Your photo",
 talk_ph:"Say something...",whisper_ph:"Whisper - only the AI sees this",whispered:"Whispered - steering the AI secretly",end:"End",transcript:"Transcript",chat_ph:"Type a message",
 listening:"Listening...",thinking:"Thinking...",speaking:"Speaking",tap_mic:"Tap the mic to talk",tap_talk:"Tap anywhere to turn the mic on",mic_retry:"Mic stopped - tap to resume",mic_muted:"Mic muted - tap to unmute",audio_muted:"No sound? Tap to unmute",ai_off:"AI is offline right now - add an API key in Settings",ai_busy:"Free AI is busy - retrying in {n}s",voice_eng:"Voice",sub_voice:"Auto = best natural voice. Cloud = neural-style online voice. On-device = iPhone voice",el_key:"ElevenLabs key (optional, most natural)",mic_na:"Mic not available here - type instead",mic_denied:"Mic blocked - allow it in Settings, or type",
 connecting:"Connecting...",ended:"Call ended",
 builder_title:"New Character",edit_char:"Edit Character",b_name:"Name",gender:"Gender",female:"Female",male:"Male",age:"Age",b_hair:"Hairstyle",b_clothes:"Clothes",b_acc:"Accessories",
 b_look:"Look / appearance",b_look_ph:"Freckles, tired eyes, small scar on the chin...",language:"Language",accent:"Accent",b_pitch:"Pitch",b_speed:"Speed",b_persona:"Personality",
 b_persona_ph:"Sarcastic but kind tattoo artist, loves bass guitar, talks fast, teases me a little.",test_voice:"Test voice",b_save:"Save & talk",b_delete:"Delete character",
 contact_edit:"Contact",c_phone:"Phone (also FaceTime)",c_wa_ph:"Same as phone if empty",c_x:"X handle",c_email:"Email / Apple ID (FaceTime, Meet, Teams)",c_zoom:"Zoom meeting ID or link",c_skype:"Teams ID (Skype moved to Teams)",
 delete:"Delete",save:"Save",saved:"Saved",
 settings:"Settings",lang_set:"App language",brain:"AI brain",brain_auto:"Auto",brain_local:"On-device",brain_key:"My API key",
 sub_brain_auto:"Free online AI for full conversations, on-device brain if offline",sub_brain_local:"Fully private, nothing leaves the phone",sub_brain_key:"Your own OpenAI or xAI key",
 provider:"Provider",api_key:"API key",model:"Model",hands_free:"Hands-free talk",sub_hands:"Mic re-opens after the character speaks",captions:"Live captions",sub_caps:"Show what you and the character say",
 aura_fx:"Live Voice Aura",sub_aura:"Soft reactive glow around the voice",ambient:"Room tone",sub_amb:"Subtle real room ambience in calls",ui_sounds:"UI sounds",orientation:"Orientation",auto:"Auto",portrait:"Portrait",landscape:"Landscape",
 test_brain:"Test",brain_ok:"AI brain works",brain_fail:"Could not reach it - using on-device brain",
 l_phone:"Call",l_ft:"FaceTime",l_fta:"FaceTime Audio",l_wa:"WhatsApp",l_x:"X Chat",l_teams:"Teams",l_zoom:"Zoom",l_meet:"Meet",l_tg:"Telegram",l_sms:"Message"},
he:{talk_lang:"שפת שיחה",sub_talk_lang:"השפה שהדמויות מדברות ושומעות - 70+ שפות",search_lang:"חיפוש בין 70+ שפות",all_langs:"כל השפות",auto_lang:"אוטומטי - מזהה לפי שמיעה",talk_ai:"דבר עם דמות AI",talk_ai_sub:"וידאו חי · כל שפה",live_on:"LIVE",detected:"מדבר",cc_on:"כתוביות פועלות",cc_off:"כתוביות כבויות",tap_interrupt:"הקש כדי לקטוע",no_match:"אין תוצאות",tagline:"שיחות אמיתיות. נוכחות אמיתית.",chat:"צ׳ט",voice:"קול",video:"וידאו",real_calls:"שיחות אמיתיות",real_calls_sub:"טלפון, FaceTime, וואטסאפ, X Chat, Teams, זום, Meet",
 tab_ai:"דמויות AI",tab_real:"שיחות אמיתיות",choose_char:"בחר דמות",grid_hint:"הקש על דמות כדי להתחיל שיחה חיה",new_char:"דמות חדשה",
 sort_used:"הכי בשימוש",sort_recent:"אחרונים",sort_popular:"פופולרי",sort_newest:"חדשים",photoreal:"אמיתי",robot:"רובוט",alien:"חייזר",animal:"חיה",custom_short:"מותאם",
 synthetic_note:"כל הדמויות הן פרסונות AI סינתטיות. הן תמיד מגלות שהן AI.",live_talk:"שיחה חיה",stage_btn:"במה",
 real_title:"שיחות אמיתיות",quick_label:"חייג לכל מספר",my_contacts:"אנשי הקשר שלי",add_contact:"הוסף איש קשר",no_contacts:"אין עדיין אנשי קשר. הוסף אחד וכל אפליקציה מתאימה תידלק.",
 apps_note:"הכפתורים פותחים את האפליקציה האמיתית באייפון. השיחה יוצאת מהטלפון שלך, לא מזויפת.",add_info:"הוסף",need_number:"הקלד מספר קודם",
 ready:"מוכן",talk_now:"דבר עכשיו",framing:"מסגור",background:"רקע",motion:"תנועה",m_static:"סטטי",m_live:"חי",
 f_face:"תקריב",f_shoulders:"ראש וכתפיים",f_medium:"בינוני",
 bg_apartment:"חדר חמים",bg_window:"חלון שמשי",bg_balcony:"מרפסת לילה",bg_cafe:"בית קפה",bg_studio:"אולפן",bg_car:"נסיעת לילה",bg_upload:"תמונה שלך",
 talk_ph:"תגיד משהו...",whisper_ph:"לחישה - רק ה-AI רואה",whispered:"נלחש - מכוון את ה-AI בסוד",end:"סיום",transcript:"תמליל",chat_ph:"כתוב הודעה",
 listening:"מקשיב/ה...",thinking:"חושב/ת...",speaking:"מדבר/ת",tap_mic:"הקש על המיקרופון כדי לדבר",tap_talk:"הקש בכל מקום כדי להפעיל מיקרופון",mic_retry:"המיקרופון נעצר - הקש להמשך",mic_muted:"המיקרופון מושתק - הקש לביטול",audio_muted:"אין קול? הקש להפעלה",ai_off:"ה-AI לא זמין כרגע - הוסף מפתח API בהגדרות",ai_busy:"ה-AI החינמי עמוס - מנסה שוב בעוד {n} שנ׳",voice_eng:"קול",sub_voice:"אוטומטי = הקול הטבעי ביותר. ענן = קול אונליין. במכשיר = קול האייפון",el_key:"מפתח ElevenLabs (אופציונלי, הכי טבעי)",mic_na:"אין מיקרופון כאן - אפשר להקליד",mic_denied:"המיקרופון חסום - אשר בהגדרות או הקלד",
 connecting:"מתחבר...",ended:"השיחה הסתיימה",
 builder_title:"דמות חדשה",edit_char:"עריכת דמות",b_name:"שם",gender:"מגדר",female:"נקבה",male:"זכר",age:"גיל",b_hair:"תסרוקת",b_clothes:"בגדים",b_acc:"אביזרים",
 b_look:"מראה",b_look_ph:"נמשים, עיניים עייפות, צלקת קטנה בסנטר...",language:"שפה",accent:"מבטא",b_pitch:"גובה קול",b_speed:"מהירות",b_persona:"אישיות",
 b_persona_ph:"מקעקעת צינית אבל חמה, אוהבת גיטרה בס, מדברת מהר, קצת עוקצנית.",test_voice:"בדיקת קול",b_save:"שמור ודבר",b_delete:"מחק דמות",
 contact_edit:"איש קשר",c_phone:"טלפון (גם FaceTime)",c_wa_ph:"כמו הטלפון אם ריק",c_x:"משתמש X",c_email:"אימייל / Apple ID (FaceTime, Meet, Teams)",c_zoom:"מזהה או קישור לזום",c_skype:"מזהה Teams (סקייפ עבר ל-Teams)",
 delete:"מחק",save:"שמור",saved:"נשמר",
 settings:"הגדרות",lang_set:"שפת האפליקציה",brain:"מוח ה-AI",brain_auto:"אוטומטי",brain_local:"במכשיר",brain_key:"מפתח API שלי",
 sub_brain_auto:"AI אונליין חינמי לשיחה מלאה, מוח מקומי אם אין רשת",sub_brain_local:"פרטי לגמרי, כלום לא יוצא מהטלפון",sub_brain_key:"מפתח OpenAI או xAI משלך",
 provider:"ספק",api_key:"מפתח API",model:"מודל",hands_free:"שיחה בלי ידיים",sub_hands:"המיקרופון נפתח שוב אחרי שהדמות מדברת",captions:"כתוביות חיות",sub_caps:"מציג מה אתה והדמות אומרים",
 aura_fx:"הילת קול חיה",sub_aura:"זוהר עדין שמגיב לקול",ambient:"צליל חדר",sub_amb:"אווירת חדר אמיתית ועדינה",ui_sounds:"צלילי ממשק",orientation:"כיוון מסך",auto:"אוטו",portrait:"אנכי",landscape:"אופקי",
 test_brain:"בדיקה",brain_ok:"מוח ה-AI עובד",brain_fail:"אין חיבור - עובר למוח המקומי",
 l_phone:"שיחה",l_ft:"FaceTime",l_fta:"FaceTime אודיו",l_wa:"וואטסאפ",l_x:"X Chat",l_teams:"Teams",l_zoom:"זום",l_meet:"Meet",l_tg:"טלגרם",l_sms:"הודעה"},
es:{talk_ai:"Habla con una persona IA",talk_ai_sub:"Vídeo en vivo · cualquier idioma",tagline:"Llamadas reales. Presencia real.",chat:"Chat",voice:"Voz",video:"Vídeo",real_calls:"Llamadas reales",tab_ai:"Personajes IA",tab_real:"Llamadas reales",choose_char:"Elige personaje",grid_hint:"Toca un personaje para hablar en vivo",
 sort_used:"Más usados",sort_recent:"Recientes",sort_popular:"Populares",sort_newest:"Más nuevos",ready:"Listo",talk_now:"Hablar ya",framing:"Encuadre",background:"Fondo",motion:"Movimiento",m_static:"Estático",m_live:"Vivo",
 talk_ph:"Di algo...",end:"Fin",settings:"Ajustes",new_char:"Nuevo personaje",live_talk:"Hablar",listening:"Escuchando...",thinking:"Pensando...",speaking:"Hablando"},
fr:{talk_ai:"Parler à une personne IA",talk_ai_sub:"Vidéo en direct · toutes les langues",tagline:"Vrais appels. Vraie présence.",chat:"Chat",voice:"Voix",video:"Vidéo",real_calls:"Vrais appels",tab_ai:"Personnages IA",tab_real:"Vrais appels",choose_char:"Choisir un personnage",grid_hint:"Touchez un personnage pour parler en direct",
 sort_used:"Plus utilisés",sort_recent:"Récents",sort_popular:"Populaires",sort_newest:"Plus récents",ready:"Prêt",talk_now:"Parler",framing:"Cadrage",background:"Décor",motion:"Mouvement",m_static:"Statique",m_live:"Vivant",
 talk_ph:"Dites quelque chose...",end:"Fin",settings:"Réglages",new_char:"Nouveau personnage",live_talk:"Parler",listening:"J'écoute...",thinking:"Je réfléchis...",speaking:"Parle"}
};
const LANGS={en:'EN',he:'HE',es:'ES',fr:'FR'};
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const t=k=>(T[S.lang]&&T[S.lang][k])||T.en[k]||k;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ================= icons ================= */
const ST='fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
const IC={
globe:'<svg viewBox="0 0 24 24" '+ST+' stroke="currentColor"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg>',
gear:'<svg viewBox="0 0 24 24" '+ST+'><circle cx="12" cy="12" r="3.2"/><path d="M19.4 14.5a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h0a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v0a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/></svg>',
home:'<svg viewBox="0 0 24 24" '+ST+'><path d="M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5.5h4V20"/></svg>',
back:'<svg viewBox="0 0 24 24" '+ST+'><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>',
chat:'<svg viewBox="0 0 24 24" '+ST+'><path d="M4 5.5h16a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1h-8l-4.5 3.5V17H4a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1z"/><path d="M7.5 10h9M7.5 13h5.5"/></svg>',
voice:'<svg viewBox="0 0 24 24" '+ST+'><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7"/><path d="M2.5 10v3M21.5 10v3" opacity=".6"/></svg>',
video:'<svg viewBox="0 0 24 24" '+ST+'><rect x="3" y="6.5" width="12.5" height="11" rx="2.5"/><path d="m15.5 11 5-3v8l-5-3z"/><circle cx="7.5" cy="10.5" r=".8" fill="currentColor"/></svg>',
plus:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2.6" stroke-linecap="round"><path d="M12 4.5v15M4.5 12h15"/></svg>',
sort:'<svg viewBox="0 0 24 24" '+ST+'><path d="M4 7h16M7 12h10M10 17h4"/></svg>',
chev:'<svg viewBox="0 0 24 24" '+ST+'><path d="m6.5 9.5 5.5 5.5 5.5-5.5"/></svg>',
phone:'<svg viewBox="0 0 24 24" '+ST+'><path d="M5 4h3.5l1.8 4.6-2.3 1.5a11 11 0 0 0 5.4 5.4l1.5-2.3L19.5 15v3.5a1.5 1.5 0 0 1-1.6 1.5A15.5 15.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z"/></svg>',
send:'<svg viewBox="0 0 24 24" '+ST+'><path d="M4 12 20 4l-5 16-3-6.5z"/><path d="m12 13.5 8-9.5"/></svg>',
lock:'<svg viewBox="0 0 24 24" '+ST+'><rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
close:'<svg viewBox="0 0 24 24" '+ST+'><path d="M6 6l12 12M18 6 6 18"/></svg>',
check:'<svg viewBox="0 0 24 24" '+ST+'><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
wave:'<svg viewBox="0 0 24 24" '+ST+'><path d="M3 12h2M7 8v8M11 4v16M15 8v8M19 10v4M21.5 12H21"/></svg>',
mic:'<svg viewBox="0 0 24 24" '+ST+'><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>',
smile:'<svg viewBox="0 0 24 24" '+ST+'><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/></svg>',
sliders:'<svg viewBox="0 0 24 24" '+ST+'><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
hangup:'<svg viewBox="0 0 24 24" '+ST+'><path d="M3 14.5c5-4.7 13-4.7 18 0l-2 2.6-3.6-1.3.1-2.4c-2-.7-4-.7-6 0l.1 2.4L5 17.1z"/></svg>',
spark:'<svg viewBox="0 0 24 24" '+ST+'><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6.3 6.3l2.5 2.5M15.2 15.2l2.5 2.5M6.3 17.7l2.5-2.5M15.2 8.8l2.5-2.5"/></svg>',
edit:'<svg viewBox="0 0 24 24" '+ST+'><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
image:'<svg viewBox="0 0 24 24" '+ST+'><rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-5 4 4 3-3 4 4"/></svg>',
user:'<svg viewBox="0 0 24 24" '+ST+'><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5"/></svg>'
};
/* app launcher brand glyphs (simple original marks, brand colours) */
const APPI={
phone:{c:'#34c759',svg:IC.phone},
ft:{c:'#2fd158',svg:IC.video},
fta:{c:'#2fd158',svg:'<svg viewBox="0 0 24 24" '+ST+'><path d="M5 4h3.5l1.8 4.6-2.3 1.5a11 11 0 0 0 5.4 5.4l1.5-2.3L19.5 15v3.5a1.5 1.5 0 0 1-1.6 1.5A15.5 15.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z"/><path d="M15 4.5a5 5 0 0 1 4.5 4.5M15 7.5a2 2 0 0 1 1.5 1.5"/></svg>'},
wa:{c:'#25d366',svg:'<svg viewBox="0 0 24 24" '+ST+'><path d="M4 20l1.3-4A8 8 0 1 1 8.2 19z"/><path d="M9 8.5c0 3.5 2.8 6.5 6.5 6.5l1-1.6-2-1-1 .9c-1.2-.5-2.2-1.5-2.7-2.7l.9-1-1-2z"/></svg>'},
x:{c:'#e7e9ea',svg:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round"><path d="M5 4l14 16M19 4 5 20"/></svg>'},
teams:{c:'#7b83eb',svg:'<svg viewBox="0 0 24 24" '+ST+'><rect x="3" y="6" width="12" height="12" rx="2"/><path d="M6.5 9.5h5M9 9.5V15"/><circle cx="18.5" cy="7.5" r="2"/><path d="M16.5 11h4v4.5a2.5 2.5 0 0 1-4 2"/></svg>'},
zoom:{c:'#2d8cff',svg:'<svg viewBox="0 0 24 24" '+ST+'><rect x="2.5" y="7" width="13" height="10" rx="3"/><path d="m15.5 11 6-3.5v9L15.5 13z"/></svg>'},
meet:{c:'#00ac47',svg:'<svg viewBox="0 0 24 24" '+ST+'><path d="M3 8.5 7.5 4H15a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 15 20H4.5A1.5 1.5 0 0 1 3 18.5z"/><path d="m16.5 10 5-3.5v11l-5-3.5"/></svg>'},
tg:{c:'#2aabee',svg:'<svg viewBox="0 0 24 24" '+ST+'><path d="M3 11.5 20.5 4.5 17.5 19.5l-5.5-4-2.5 3v-4.5L17 8l-9.5 6z"/></svg>'},
sms:{c:'#34c759',svg:IC.chat}
};
const ORB={
heart:'<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11z"/></svg>',
fire:'<svg viewBox="0 0 24 24"><path d="M12 2.5c.5 3-1.5 4.5-3 6.5-1.5 2-2 3.5-1 5.5-1.5-.5-2.5-2-2.5-3.5C3.5 13 3 15 4 17c1.5 3 4.5 4.5 8 4.5s6.5-2.5 7-6.5c.4-3-1-5.5-3-7.5.2 2-.8 3-2 3.5.8-3-.5-6-2-8.5z"/></svg>',
star:'<svg viewBox="0 0 24 24"><path d="m12 2 2.8 6.2 6.7.7-5 4.5 1.5 6.6L12 16.6 6 20l1.5-6.6-5-4.5 6.7-.7z"/></svg>',
bolt:'<svg viewBox="0 0 24 24"><path d="M13.5 2 4.5 13.5H11L9.5 22l10-12.5H13z"/></svg>',
smile:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M7.5 14a5 5 0 0 0 9 0z" fill="#3a1a8a" opacity=".85"/><circle cx="8.8" cy="9.5" r="1.4" fill="#3a1a8a"/><circle cx="15.2" cy="9.5" r="1.4" fill="#3a1a8a"/></svg>'
};
const REACTS=[['heart','o-heart'],['fire','o-fire'],['star','o-star'],['bolt','o-bolt'],['smile','o-smile']];

/* ================= characters ================= */
const DAY=86400000;
/* human characters: candid real-photo portraits + matted idle/talk video loops (assets/people/<id>/) */
const CHARS=[
 {id:'nova',name:'Nova',g:'female',age:'30s',kind:'human',bg:'window',pitch:1.0,rate:1.0,use:48,pop:9100,ago:.2,born:1,
  job:'documentary photographer',persona:'Warm, curious and a great listener. Gentle humor, asks real follow-up questions, notices small details. Loves old film cameras, long night drives and strong coffee.'},
 {id:'orion',name:'Orion',g:'male',age:'40s',kind:'human',bg:'studio',pitch:.9,rate:.98,use:41,pop:9600,ago:1.1,born:2,
  job:'startup founder and ex-engineer',persona:'Straight-talking and practical with dry wit. Gives clear opinions, hates fluff, loves Tesla, rockets, markets and building things. Says what he really thinks.'},
 {id:'luna',name:'Luna',g:'female',age:'20s',kind:'human',bg:'apartment',pitch:1.12,rate:1.07,use:33,pop:7400,ago:3.4,born:3,
  job:'illustrator and late-night gamer',persona:'Cheeky, playful and fast. Teases a little, uses casual slang, gets excited about arcade games, caricatures, anime and weird internet stuff.'},
 {id:'atlas',name:'Atlas',g:'male',age:'50s',kind:'human',bg:'balcony',pitch:.82,rate:.93,use:27,pop:8200,ago:.6,born:4,
  job:'retired airline captain turned mentor',persona:'Calm, measured and wise. Speaks slowly, tells short stories from flying around the world, gives grounded advice without lecturing.'},
 {id:'dalia',name:'Dalia',g:'female',age:'50s',kind:'human',bg:'cafe',pitch:.97,rate:.96,use:12,pop:7900,ago:.3,born:15,
  job:'family doctor and weekend potter',persona:'Grounded, warm and frank with a dry motherly sense of humor. Listens closely, gives honest practical advice about health, family and everyday life, loves her garden, her pottery wheel and old Israeli songs.'},
 {id:'aria',name:'Aria',g:'female',age:'30s',kind:'human',bg:'cafe',pitch:1.0,rate:.98,use:19,pop:6900,ago:2.0,born:6,
  job:'music producer and bass player',persona:'Relaxed, encouraging and funny. Explains music simply without theory jargon, loves groove, bass lines and beat-style music, hypes people up.'},
 {id:'kai',name:'Kai',g:'male',age:'20s',kind:'human',bg:'car',pitch:1.0,rate:1.05,use:14,pop:7700,ago:.9,born:8,
  job:'game developer',persona:'Laid-back, nerdy and honest. Talks about games, code, AI and skateboarding, says "honestly" a lot, gets hyped about cool ideas.'},
 {id:'mira',name:'Mira',g:'female',age:'30s',kind:'human',bg:'apartment',lang:'he',pitch:1.04,rate:1.0,use:7,pop:5800,ago:12,born:11,
  job:'chef with a small restaurant',persona:'Warm, witty and direct, Israeli humor. Talks about food, cooking at night and life, gives honest opinions with a smile.'},
 {id:'sol',name:'Sol',g:'male',age:'60s',kind:'human',bg:'window',pitch:.8,rate:.9,use:2,pop:5200,ago:15,born:14,
  job:'retired carpenter and sailor',persona:'Kind grandfatherly warmth, slow storyteller, practical wisdom about life, wood, the sea and patience. Gently funny.'},
 {id:'vex',name:'Vex',g:null,age:'',kind:'robot',bg:'studio',pitch:.7,rate:1.0,use:22,pop:8800,ago:5.2,born:5,job:'android analyst',persona:'Precise, logical, deadpan humor, curious about humans, speaks in short exact sentences.'},
 {id:'zara',name:'Zara',g:null,age:'',kind:'alien',bg:'balcony',pitch:1.25,rate:.92,use:16,pop:6100,ago:8,born:7,job:'visitor from a distant ocean world',persona:'Soft, dreamy and curious about Earth, finds ordinary things magical, asks innocent questions.'},
 {id:'sable',name:'Sable',g:null,age:'',kind:'animal',bg:'car',pitch:.75,rate:.95,use:11,pop:9300,ago:4.1,born:9,job:'panther strategist',persona:'Cool, confident and a bit smug, sharp business advice with feline swagger.'},
 {id:'lyra',name:'Lyra',g:null,age:'',kind:'robot',bg:'studio',pitch:1.2,rate:1.0,use:9,pop:6600,ago:6.5,born:10,job:'companion robot',persona:'Warm, gentle robot who is learning emotions, kind and a little funny.'},
 {id:'nyx',name:'Nyx',g:null,age:'',kind:'alien',bg:'balcony',pitch:.85,rate:.9,use:5,pop:8400,ago:1.6,born:12,job:'night-sky wanderer',persona:'Mysterious, poetic, speaks in calm riddles but stays helpful.'},
 {id:'ruki',name:'Ruki',g:null,age:'',kind:'animal',bg:'apartment',pitch:1.35,rate:1.1,use:3,pop:7200,ago:9.3,born:13,job:'fox trickster',persona:'Playful mischievous fox, quick jokes, loves snacks and pranks.'}
].map(c=>Object.assign({lang:'auto',accent:'auto',hair:'',clothes:'',acc:[],look:''},c));


const DEF={lang:'en',orient:'auto',aura:true,ambient:true,ui:true,mode:'video',brain:'auto',provider:'xai',apiKey:'',model:'',hands:true,voice:'auto',elKey:'',caps:true,motion:'live',framing:'shoulders',talkLang:'auto'};
let S=Object.assign({},DEF);
const lsGet=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
Object.assign(S,lsGet('xcall_settings',{}));
try{const l=localStorage.getItem('xcall_lang');if(l&&T[l])S.lang=l}catch(e){}
const save=()=>{lsSet('xcall_settings',S);try{localStorage.setItem('xcall_lang',S.lang)}catch(e){}};
if(S.v!==5){S.hands=true;S.v=5;if(!S.voice)S.voice='auto';save()}

let CUSTOMS=lsGet('xcall_custom_chars2',[]); if(!Array.isArray(CUSTOMS))CUSTOMS=[];
const allChars=()=>CHARS.concat(CUSTOMS);
const findChar=id=>allChars().find(c=>c.id===id);
let USAGE=lsGet('xcall_char_usage',null), LAST=lsGet('xcall_char_recent',null); const NOW0=Date.now();
if(!USAGE||typeof USAGE!=='object'){USAGE={};CHARS.forEach(c=>USAGE[c.id]=c.use);lsSet('xcall_char_usage',USAGE)}
if(!LAST||typeof LAST!=='object'){LAST={};CHARS.forEach(c=>LAST[c.id]=NOW0-c.ago*DAY);lsSet('xcall_char_recent',LAST)}
CHARS.forEach(c=>{if(USAGE[c.id]==null)USAGE[c.id]=c.use;if(LAST[c.id]==null)LAST[c.id]=NOW0-c.ago*DAY});
const SORTS=['used','recent','popular','newest'];
let SORT=(()=>{try{const v=localStorage.getItem('xcall_char_sort');return SORTS.includes(v)?v:'used'}catch(e){return 'used'}})();
let cur=findChar(lsGet('xcall_cur','nova'))||CHARS[0];
let hist=['home'], active='home', callState='idle';
let bgKey=lsGet('xcall_bg',null), framing=S.framing||'shoulders';

/* asset helpers */
const BASE_OF=c=>c.custom?findChar(c.base)||CHARS[0]:c;
const isHuman=c=>BASE_OF(c).kind==='human';
const tileImg=c=>{const b=BASE_OF(c);return b.kind==='human'?'./assets/people/'+b.id+'/tile.jpg':'./assets/chars/'+b.id+'.jpg'};
const cutImg=c=>'./assets/people/'+BASE_OF(c).id+'/cut.webp';
const vidSrc=(c,m)=>'./assets/people/'+BASE_OF(c).id+'/'+m+'.mp4';
const nameOf=c=>c.name||t('custom_short');
const BGS=['apartment','window','balcony','cafe','studio','car'];
const bgSrc=k=>k==='upload'?(lsGet('xcall_bg_upload','')||'./assets/bg/apartment.jpg'):'./assets/bg/'+k+'.jpg';
const bgThumb=k=>'./assets/bg/'+k+'_s.jpg';

/* ================= audio ================= */
let ac=null, master=null, room=null;
function ctx(){ if(!ac){const A=window.AudioContext||window.webkitAudioContext; if(!A)return null; try{ac=new A()}catch(e){return null} master=ac.createGain(); master.gain.value=.9; master.connect(ac.destination);} if(ac.state==='suspended')ac.resume().catch(()=>{}); return ac;}
function tone(f,d=.12,type='sine',v=.07,when=0,slide=0){ if(!S.ui)return; const a=ctx(); if(!a)return; const o=a.createOscillator(),g=a.createGain(); const n=a.currentTime+when;
  o.type=type;o.frequency.setValueAtTime(f,n); if(slide)o.frequency.exponentialRampToValueAtTime(f*slide,n+d); g.gain.setValueAtTime(0,n); g.gain.linearRampToValueAtTime(v,n+.008); g.gain.exponentialRampToValueAtTime(.0001,n+d);
  o.connect(g);g.connect(master);o.start(n);o.stop(n+d+.02);}
const sfx={click:()=>{tone(1250,.05,'triangle',.05,0,.7);tone(620,.07,'sine',.035)},
 chime:()=>{[784,988,1319].forEach((f,i)=>tone(f,.45,'sine',.045,i*.08))},
 open:()=>{tone(420,.14,'sine',.04,0,1.6);tone(840,.18,'sine',.025,.04)},
 pop:()=>{tone(520,.1,'sine',.06,0,2.2)},
 connect:()=>{tone(660,.12,'sine',.05);tone(990,.22,'sine',.05,.11)},
 end:()=>{tone(520,.22,'sine',.05,0,.6);tone(390,.3,'sine',.045,.12,.6)}};
function noiseBuf(a,sec,brown){const b=a.createBuffer(1,a.sampleRate*sec,a.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;if(brown){l=(l+.02*w)/1.02;d[i]=l*3.2}else d[i]=w}return b}
/* per-room ambience: filtered noise beds + sparse organic events */
const ROOM={apartment:{f:380,g:.05,ev:'tv'},window:{f:1400,g:.022,ev:'bird'},balcony:{f:700,g:.05,ev:'city'},cafe:{f:1100,g:.06,ev:'cup'},studio:{f:250,g:.018,ev:null},car:{f:160,g:.09,ev:'pass'},upload:{f:400,g:.03,ev:null}};
function roomTone(on,key){ const a=ctx(); if(!a)return;
  if(room){const r=room;room=null;try{r.g.gain.linearRampToValueAtTime(0,a.currentTime+.6)}catch(e){}clearInterval(r.iv);setTimeout(()=>{try{r.src.stop();r.g.disconnect()}catch(e){}},800)}
  if(!on||!S.ambient)return;
  const cfg=ROOM[key]||ROOM.apartment; const g=a.createGain();g.gain.value=0;g.connect(master);g.gain.linearRampToValueAtTime(cfg.g,a.currentTime+1.5);
  const src=a.createBufferSource();src.buffer=noiseBuf(a,3,true);src.loop=true;const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=cfg.f;src.connect(f);f.connect(g);src.start();
  const ev=()=>{ if(!room||Math.random()<.45)return; const n=a.currentTime;
    if(cfg.ev==='bird'){for(let i=0;i<3;i++){const o=a.createOscillator(),eg=a.createGain();o.frequency.setValueAtTime(2600+Math.random()*900,n+i*.11);o.frequency.exponentialRampToValueAtTime(3800,n+i*.11+.07);eg.gain.setValueAtTime(0,n+i*.11);eg.gain.linearRampToValueAtTime(.012,n+i*.11+.01);eg.gain.exponentialRampToValueAtTime(.0001,n+i*.11+.09);o.connect(eg);eg.connect(g);o.start(n+i*.11);o.stop(n+i*.11+.1)}}
    else if(cfg.ev==='cup'){const o=a.createOscillator(),eg=a.createGain();o.type='triangle';o.frequency.value=1900+Math.random()*700;eg.gain.setValueAtTime(.025,n);eg.gain.exponentialRampToValueAtTime(.0001,n+.25);o.connect(eg);eg.connect(g);o.start(n);o.stop(n+.3)}
    else if(cfg.ev==='pass'||cfg.ev==='city'){const s2=a.createBufferSource();s2.buffer=noiseBuf(a,2.5,false);const bp=a.createBiquadFilter();bp.type='bandpass';bp.frequency.value=cfg.ev==='pass'?500:300;bp.Q.value=.7;const eg=a.createGain();eg.gain.setValueAtTime(0,n);eg.gain.linearRampToValueAtTime(cfg.ev==='pass'?.05:.025,n+1.1);eg.gain.linearRampToValueAtTime(0,n+2.4);s2.connect(bp);bp.connect(eg);eg.connect(g);s2.start(n);s2.stop(n+2.5)}
    else if(cfg.ev==='tv'){const s2=a.createBufferSource();s2.buffer=noiseBuf(a,1.6,false);const bp=a.createBiquadFilter();bp.type='bandpass';bp.frequency.value=700+Math.random()*500;bp.Q.value=4;const eg=a.createGain();eg.gain.setValueAtTime(0,n);eg.gain.linearRampToValueAtTime(.008,n+.2);eg.gain.linearRampToValueAtTime(0,n+1.5);s2.connect(bp);bp.connect(eg);eg.connect(g);s2.start(n);s2.stop(n+1.6)}
  };
  room={g,src,iv:setInterval(ev,2600)};
}

/* ================= helpers ================= */
const toast=(m,ms=1900)=>{const e=$('#toast');e.textContent=m;e.classList.add('show');clearTimeout(toast._t);toast._t=setTimeout(()=>e.classList.remove('show'),ms)};
function applyIcons(root=document){$$('[data-icon]',root).forEach(e=>{if(!e.dataset.done){e.innerHTML=IC[e.dataset.icon]||'';e.dataset.done=1}})}
function applyLang(){
  const rtl=S.lang==='he'; document.documentElement.lang=S.lang; document.documentElement.dir=rtl?'rtl':'ltr';
  $$('[data-i18n]').forEach(e=>e.textContent=t(e.dataset.i18n));
  $$('[data-i18n-ph]').forEach(e=>e.placeholder=t(e.dataset.i18nPh));
  $('#langCode').textContent=LANGS[S.lang];
  $$('#langMenu button').forEach(b=>b.classList.toggle('on',b.dataset.lang===S.lang));
  buildChars();buildSort();buildContacts();buildQuick();buildTray();buildSettings();updateLiveTexts();
}
function layout(){ const land=S.orient==='landscape'||(S.orient==='auto'&&innerWidth>innerHeight); document.documentElement.classList.toggle('land',land); sizeCanvases(); fitChars(); }
addEventListener('resize',()=>{layout();setTimeout(layout,250)});addEventListener('orientationchange',()=>setTimeout(layout,300));

/* ================= navigation ================= */
function go(name,push=true){
  if(name===active)return;
  const from=active;
  if(from==='live'&&name!=='settings')endCall(true);
  $$('.screen').forEach(s=>s.classList.toggle('active',s.dataset.screen===name));
  if(push)hist.push(name);
  active=name;
  if(name==='chars')requestAnimationFrame(fitChars);
  sfx.open();
}
function back(){ if(hist.length>1)hist.pop(); go(hist[hist.length-1]||'home',false); }
function home(){hist=['home'];go('home',false);}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-goto]')){ if(active!=='settings'){hist.push('settings');go('settings',false)} sfx.click(); return;}
  if(e.target.closest('[data-home]')){sfx.click();home();return}
  if(e.target.closest('[data-back]')){sfx.click();back();return}
  const tb=e.target.closest('.tabs button'); if(tb){sfx.click(); const to=tb.dataset.tab==='ai'?'chars':'contacts'; if(active!==to){hist[hist.length-1]=to;go(to,false)} return;}
});
$('#settingsClose').onclick=()=>{sfx.click();back()};
$('#langBtn').onclick=e=>{e.stopPropagation();$('#langMenu').classList.toggle('open');sfx.click()};
document.addEventListener('click',e=>{if(!e.target.closest('.lang-wrap'))$('#langMenu').classList.remove('open')});
$$('#langMenu button').forEach(b=>b.onclick=()=>{setLang(b.dataset.lang);$('#langMenu').classList.remove('open')});
function setLang(l){S.lang=l;save();applyLang();sfx.chime()}
function setMode(m){S.mode=m;save();$$('#homeModes .mode-btn').forEach(b=>b.classList.toggle('sel',b.dataset.mode===m))}
$$('#homeModes .mode-btn').forEach(b=>b.onclick=()=>{setMode(b.dataset.mode);sfx.chime();hist=['home'];go('chars')});
$('#homeApps').onclick=()=>{sfx.chime();hist=['home'];go('contacts')};
$('#homeTalk').onclick=()=>{unlockSpeech();setMode('video');sfx.chime();hist=['home'];go('chars');const sc=$('#charsScroll');if(sc)sc.scrollTop=0};

/* ================= character grid ================= */
function bump(c){ if(!c||!c.id)return; USAGE[c.id]=(USAGE[c.id]||0)+1; LAST[c.id]=Date.now(); lsSet('xcall_char_usage',USAGE); lsSet('xcall_char_recent',LAST); }
function sortedChars(){
  const L=allChars(), idx=new Map(L.map((c,i)=>[c,i]));
  const born=c=>c.born||0, use=c=>USAGE[c.id]||0, last=c=>LAST[c.id]||0, pop=c=>c.pop||0;
  const cmp={used:(a,b)=>use(b)-use(a)||last(b)-last(a)||idx.get(a)-idx.get(b),recent:(a,b)=>last(b)-last(a)||use(b)-use(a),
    popular:(a,b)=>pop(b)-pop(a)||use(b)-use(a),newest:(a,b)=>born(b)-born(a)||idx.get(b)-idx.get(a)}[SORT];
  return L.slice().sort(cmp);
}
function tagOf(c){return c.custom?t('custom_short'):c.kind==='human'?t('photoreal'):t(c.kind)}
function descOf(c){const b=BASE_OF(c);const g=c.g||b.g;return [g?t(g):t(b.kind),c.age||b.age,langName(charLang(c))].filter(Boolean).join(' - ')}
function buildChars(){
  const grid=$('#charGrid'); grid.innerHTML='';
  const ct=document.createElement('button'); ct.className='tile custom'; ct.dataset.id='plus';
  ct.innerHTML='<span class="plus">'+IC.plus+'</span><span class="nm sheen">'+esc(t('new_char'))+'</span>';
  ct.onclick=()=>{sfx.open();openBuilder(null)}; grid.appendChild(ct);
  sortedChars().forEach(c=>{
    const b=document.createElement('div'); b.className='tile kind-'+(c.custom?'custom-char':BASE_OF(c).kind)+(c.id===cur.id?' sel':''); b.dataset.id=c.id; b.setAttribute('role','button'); b.tabIndex=0;
    const badges=c.custom?[c.hair,c.clothes].concat(c.acc||[]).filter(Boolean).slice(0,2).map(x=>'<i>'+esc(OPTL(x))+'</i>').join(''):'';
    b.innerHTML='<div class="ph" style="background-image:url('+tileImg(c)+')"></div><div class="shade"></div><span class="tag">'+esc(tagOf(c))+'</span>'+
      (c.custom?'<button class="mini edit" aria-label="Edit">'+IC.edit+'</button>':'<button class="mini stage" aria-label="Stage">'+IC.sliders+'</button>')+
      '<div class="info"><span class="nm sheen">'+esc(nameOf(c))+'</span><span class="ds">'+esc(descOf(c))+'</span>'+(badges?'<span class="bdg">'+badges+'</span>':'')+
      '<span class="lt"><span class="dot"></span>'+esc(t('live_talk'))+'</span></div>';
    b.onclick=e=>{
      if(e.target.closest('.mini.edit')){e.stopPropagation();sfx.open();openBuilder(c);return}
      const stageOnly=!!e.target.closest('.mini.stage');
      cur=c; lsSet('xcall_cur',c.id); $$('.tile',grid).forEach(x=>x.classList.toggle('sel',x===b)); sfx.chime();
      unlockSpeech(); if(!stageOnly)primeMic();
      openLive(!stageOnly);
    };
    grid.appendChild(b);
  });
  fitChars();
}
function buildSort(){
  $('#sortLabel').textContent=t('sort_'+SORT);
  const m=$('#sortMenu'); m.innerHTML='';
  SORTS.forEach(k=>{const b=document.createElement('button');b.setAttribute('role','option');b.className=k===SORT?'on':'';b.setAttribute('aria-selected',k===SORT);
    b.innerHTML='<span>'+esc(t('sort_'+k))+'</span><span class="ck">'+IC.check+'</span>';
    b.onclick=e=>{e.stopPropagation();SORT=k;try{localStorage.setItem('xcall_char_sort',k)}catch(err){};buildSort();closeSort();buildChars();$('#charsScroll').scrollTop=0;sfx.click()};
    m.appendChild(b)});
}
function closeSort(){$('#sortMenu').classList.remove('open');$('#sortBtn').setAttribute('aria-expanded','false')}
$('#sortBtn').onclick=e=>{e.stopPropagation();const o=!$('#sortMenu').classList.contains('open');$('#sortMenu').classList.toggle('open',o);$('#sortBtn').setAttribute('aria-expanded',o);sfx.click()};
document.addEventListener('click',e=>{if(!e.target.closest('.sort-wrap'))closeSort()});
/* tiles sized so the bottom visible row is always cut off (scroll cue) */
function fitChars(){
  const sc=$('#charsScroll'), grid=$('#charGrid'); if(!sc||!grid||!grid.clientWidth)return;
  const land=document.documentElement.classList.contains('land');
  const cols=land?4:2, fullRows=land?1:2, peek=land?.62:.55;
  const gap=parseFloat(getComputedStyle(grid).rowGap)||14;
  const top=grid.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop;
  const avail=sc.clientHeight - top;
  let h=(avail - fullRows*gap)/(fullRows+peek);
  const w=(grid.clientWidth - gap*(cols-1))/cols;
  h=Math.max(w*1.05, Math.min(h, w*1.42));
  grid.style.setProperty('--tile-h', Math.round(h)+'px');
  updateFade();
}
function updateFade(){const sc=$('#charsScroll'),f=$('.chars-fade');if(!sc||!f)return;f.classList.toggle('end',sc.scrollTop+sc.clientHeight>=sc.scrollHeight-6)}
$('#charsScroll').addEventListener('scroll',updateFade,{passive:true});

/* ================= character builder ================= */
const OPTS={g:['female','male'],age:['20s','30s','40s','50s','60s'],
 hair:['messy waves','short fade','curly bob','long straight','buzzcut','ponytail','silver streaks','loose bun'],
 clothes:['leather jacket','oversized hoodie','crisp blazer','vintage tee','turtleneck','linen shirt','summer dress','flannel shirt'],
 acc:['glasses','sunglasses','hoop earrings','stud earrings','beanie','chain necklace','headphones','nose ring'],
 bg:BGS, accent:['auto','us','uk','au','ie','in']};
const OPT_HE={'messy waves':'גלים פרועים','short fade':'פייד קצר','curly bob':'בוב מתולתל','long straight':'ארוך חלק','buzzcut':'קצוץ','ponytail':'קוקו','silver streaks':'פסים כסופים','loose bun':'קוקו מפוזר',
 'leather jacket':'מעיל עור','oversized hoodie':'קפוצ׳ון רחב','crisp blazer':'בלייזר מחויט','vintage tee':'טי וינטג׳','turtleneck':'גולף','linen shirt':'חולצת פשתן','summer dress':'שמלת קיץ','flannel shirt':'חולצת פלנל',
 'glasses':'משקפיים','sunglasses':'משקפי שמש','hoop earrings':'עגילי חישוק','stud earrings':'עגילים צמודים','beanie':'כובע גרב','chain necklace':'שרשרת','headphones':'אוזניות','nose ring':'עגיל באף'};
const OPTL=v=>S.lang==='he'&&OPT_HE[v]?OPT_HE[v]:v.replace(/^./,m=>m.toUpperCase());
const WL=[['en','English','English','en-US'],['he','Hebrew','עברית','he-IL'],['ar','Arabic','العربية','ar-SA'],['es','Spanish','Español','es-ES'],['esmx','Spanish (Mexico)','Español (México)','es-MX'],
 ['fr','French','Français','fr-FR'],['frca','French (Canada)','Français (Canada)','fr-CA'],['de','German','Deutsch','de-DE'],['it','Italian','Italiano','it-IT'],['pt','Portuguese (Brazil)','Português (Brasil)','pt-BR'],['ptpt','Portuguese (Portugal)','Português (Portugal)','pt-PT'],
 ['ru','Russian','Русский','ru-RU'],['uk','Ukrainian','Українська','uk-UA'],['ja','Japanese','日本語','ja-JP'],['ko','Korean','한국어','ko-KR'],['zh','Mandarin Chinese','中文 (普通话)','zh-CN'],['zhtw','Chinese (Taiwan)','中文 (台灣)','zh-TW'],['yue','Cantonese','粵語','zh-HK'],
 ['hi','Hindi','हिन्दी','hi-IN'],['tr','Turkish','Türkçe','tr-TR'],['el','Greek','Ελληνικά','el-GR'],['pl','Polish','Polski','pl-PL'],['nl','Dutch','Nederlands','nl-NL'],['sv','Swedish','Svenska','sv-SE'],['nb','Norwegian','Norsk','nb-NO'],
 ['da','Danish','Dansk','da-DK'],['fi','Finnish','Suomi','fi-FI'],['cs','Czech','Čeština','cs-CZ'],['sk','Slovak','Slovenčina','sk-SK'],['ro','Romanian','Română','ro-RO'],['hu','Hungarian','Magyar','hu-HU'],['bg','Bulgarian','Български','bg-BG'],
 ['hr','Croatian','Hrvatski','hr-HR'],['sr','Serbian','Српски','sr-RS'],['sl','Slovenian','Slovenščina','sl-SI'],['bs','Bosnian','Bosanski','bs-BA'],['mk','Macedonian','Македонски','mk-MK'],['sq','Albanian','Shqip','sq-AL'],
 ['lt','Lithuanian','Lietuvių','lt-LT'],['lv','Latvian','Latviešu','lv-LV'],['et','Estonian','Eesti','et-EE'],['th','Thai','ไทย','th-TH'],['vi','Vietnamese','Tiếng Việt','vi-VN'],['id','Indonesian','Bahasa Indonesia','id-ID'],
 ['ms','Malay','Bahasa Melayu','ms-MY'],['fil','Filipino','Filipino','fil-PH'],['fa','Persian','فارسی','fa-IR'],['ur','Urdu','اردو','ur-PK'],['bn','Bengali','বাংলা','bn-IN'],['ta','Tamil','தமிழ்','ta-IN'],['te','Telugu','తెలుగు','te-IN'],
 ['mr','Marathi','मराठी','mr-IN'],['gu','Gujarati','ગુજરાતી','gu-IN'],['kn','Kannada','ಕನ್ನಡ','kn-IN'],['ml','Malayalam','മലയാളം','ml-IN'],['pa','Punjabi','ਪੰਜਾਬੀ','pa-IN'],['ne','Nepali','नेपाली','ne-NP'],['si','Sinhala','සිංහල','si-LK'],
 ['sw','Swahili','Kiswahili','sw-KE'],['am','Amharic','አማርኛ','am-ET'],['zu','Zulu','isiZulu','zu-ZA'],['af','Afrikaans','Afrikaans','af-ZA'],['yo','Yoruba','Yorùbá','yo-NG'],['so','Somali','Soomaali','so-SO'],
 ['ca','Catalan','Català','ca-ES'],['eu','Basque','Euskara','eu-ES'],['gl','Galician','Galego','gl-ES'],['is','Icelandic','Íslenska','is-IS'],['ga','Irish','Gaeilge','ga-IE'],['cy','Welsh','Cymraeg','cy-GB'],
 ['ka','Georgian','ქართული','ka-GE'],['hy','Armenian','Հայերեն','hy-AM'],['az','Azerbaijani','Azərbaycan','az-AZ'],['kk','Kazakh','Қазақ','kk-KZ'],['uz','Uzbek','Oʻzbek','uz-UZ'],['mn','Mongolian','Монгол','mn-MN'],
 ['km','Khmer','ខ្មែរ','km-KH'],['lo','Lao','ລາວ','lo-LA'],['my','Burmese','မြန်မာ','my-MM']];
const WLM={};WL.forEach(r=>WLM[r[0]]={en:r[1],nat:r[2],bcp:r[3]});
const LANG_NAMES={};WL.forEach(r=>LANG_NAMES[r[0]]=r[2]);
const langName=l=>LANG_NAMES[l]||l;
const ACC_L={auto:'Auto',us:'US',uk:'UK',au:'Australian',ie:'Irish',in:'Indian'};
const autoMode=()=>!S.talkLang||S.talkLang==='auto';
let spokenLang=null;
function charLang(c){const d=S.talkLang; if(d&&d!=='auto'&&WLM[d])return d; if(spokenLang&&WLM[spokenLang])return spokenLang; if(c.lang&&c.lang!=='auto'&&WLM[c.lang])return c.lang; return S.lang}
/* auto language detection by ear: script detection + common-word scoring for Latin languages */
const SCRIPTS=[[/[\u0590-\u05FF]/g,'he'],[/[\u0600-\u06FF\u0750-\u077F]/g,'ar'],[/[\u3040-\u30FF]/g,'ja'],[/[\uAC00-\uD7AF\u1100-\u11FF]/g,'ko'],[/[\u4E00-\u9FFF]/g,'zh'],[/[\u0400-\u04FF]/g,'ru'],[/[\u0370-\u03FF]/g,'el'],
 [/[\u0E00-\u0E7F]/g,'th'],[/[\u0900-\u097F]/g,'hi'],[/[\u0980-\u09FF]/g,'bn'],[/[\u0A00-\u0A7F]/g,'pa'],[/[\u0A80-\u0AFF]/g,'gu'],[/[\u0B80-\u0BFF]/g,'ta'],[/[\u0C00-\u0C7F]/g,'te'],[/[\u0C80-\u0CFF]/g,'kn'],[/[\u0D00-\u0D7F]/g,'ml'],
 [/[\u0D80-\u0DFF]/g,'si'],[/[\u10A0-\u10FF]/g,'ka'],[/[\u0530-\u058F]/g,'hy'],[/[\u1200-\u137F]/g,'am'],[/[\u1780-\u17FF]/g,'km'],[/[\u0E80-\u0EFF]/g,'lo'],[/[\u1000-\u109F]/g,'my']];
const LWORDS={en:'the and you are is it what how i to my me that this have do not with for was just so yeah hey hello really know think like',
 es:'el la los las que de y es en un una yo tu no por qué cómo estás hola pero muy bien gracias está soy eres',
 fr:'le la les et est un une je tu vous pas que qui comment ça va bonjour merci oui avec pour mais très c\'est suis',
 de:'der die das und ist ich du nicht ein eine wie geht es mir dir was hallo danke ja sehr bin bist auch',
 it:'il lo la gli che di e è un una io tu non come stai ciao grazie sono sei molto bene per cosa',
 pt:'o a os as que de e é um uma eu você não como está olá obrigado sim muito bem para tudo sou',
 nl:'de het een en is ik jij je niet hoe gaat met wat hallo dank ja heel ben',
 tr:'ve bir bu ben sen ne nasıl merhaba teşekkürler evet çok iyi değil mi var',
 pl:'i w nie jest się że to jak co cześć dziękuję tak bardzo jestem ty',
 sv:'och är jag du inte det hur mår hej tack ja mycket en ett',
 id:'dan yang ini itu saya kamu tidak apa bagaimana halo terima kasih ya sangat aku',
 vi:'và là tôi bạn không có gì như thế nào xin chào cảm ơn rất được'};
const LWS={};for(const k in LWORDS)LWS[k]=new Set(LWORDS[k].split(' '));
function detectLang(text){ const s=String(text||''); if(!s.trim())return null; let best=null,bn=0;
  for(const [re,l] of SCRIPTS){const n=(s.match(re)||[]).length;if(n>bn){bn=n;best=l}}
  if(best&&bn>=2){ if(best==='ar'){ if(/[ٹڈڑںےۓ]/.test(s))return 'ur'; if(/[پچژگک]/.test(s))return 'fa'; }
    if(best==='ru'){ if(/[іїєґ]/i.test(s))return 'uk'; } if(best==='zh'&&/[\u3040-\u30FF]/.test(s))return 'ja'; return best; }
  const w=s.toLowerCase().replace(/[^\p{L}\s']/gu,' ').split(/\s+/).filter(Boolean); if(!w.length)return null;
  const sc={};for(const k in LWS){sc[k]=0;for(const x of w)if(LWS[k].has(x))sc[k]++}
  if(/[ñ¿¡]/.test(s))sc.es+=2; if(/[ãõ]|ção/.test(s))sc.pt+=2; if(/[àâçèêëîïôœùû]/.test(s))sc.fr+=1.5; if(/[äöüß]/.test(s))sc.de+=1.5; if(/[ğışİ]/.test(s))sc.tr+=2; if(/[ąćęłńśźż]/.test(s))sc.pl+=2; if(/[ăắằẳẵặơưđ]/.test(s))sc.vi+=3; if(/[åø]/.test(s))sc.sv+=1;
  let bl=null,bv=0,sec=0;for(const k in sc){if(sc[k]>bv){sec=bv;bv=sc[k];bl=k}else if(sc[k]>sec)sec=sc[k]}
  if(bl&&bv>=1&&bv>sec)return bl; return null; }
let langChipT=0;
function noteUserLang(text){ if(!autoMode())return; const l=detectLang(text); if(!l||!WLM[l])return; const prev=charLang(cur); spokenLang=l;
  if(l!==prev){ stopListen(); updateLangChip(true); updateLiveTexts(); } else updateLangChip(false); }
function updateLangChip(flash){ const el=$('#langChip'); if(!el)return; const l=charLang(cur); const m=WLM[l]||WLM.en;
  el.innerHTML='<i></i><span>'+(autoMode()?'Auto · ':'')+esc(m.bcp.split('-')[0].toUpperCase())+'</span>'; el.title=m.nat;
  if(flash){el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')} }

function presetFor(d){
  const g=d.g,a=parseInt(d.age)||30;
  if(g==='male'){return a<30?'kai':a<50?'orion':a<60?'atlas':'sol'}
  if(a<30)return 'luna'; if(a>=40)return 'dalia';
  if(/curly bob|ponytail/.test(d.hair))return 'aria'; if(/bun|straight|silver/.test(d.hair))return 'mira'; return 'nova';
}
let B=null, editing=null;
function openBuilder(c){
  editing=c;
  B=c?JSON.parse(JSON.stringify(c)):{name:'',g:'female',age:'30s',hair:'messy waves',clothes:'vintage tee',acc:[],look:'',bg:'apartment',lang:S.lang,accent:'auto',pitch:1,rate:1,persona:''};
  $('#builderTitle').textContent=t(c?'edit_char':'builder_title');
  $('#bName').value=B.name||''; $('#bLook').value=B.look||''; $('#bPersona').value=B.persona||'';
  $('#bPitch').value=B.pitch||1; $('#bRate').value=B.rate||1; syncSliders();
  $('#bDelete').style.display=c?'':'none';
  $$('#builder .seg[data-b]').forEach(seg=>{const k=seg.dataset.b; seg.innerHTML='';
    OPTS[k].forEach(v=>{const b=document.createElement('button');b.type='button';b.dataset.v=v;
      b.textContent=k==='age'?v:k==='g'?t(v):k==='bg'?t('bg_'+v):k==='lang'?langName(v):k==='accent'?ACC_L[v]:OPTL(v);
      const on=k==='acc'?(B.acc||[]).includes(v):B[k]===v; b.classList.toggle('on',on);
      b.onclick=()=>{ if(k==='acc'){const s=new Set(B.acc||[]);s.has(v)?s.delete(v):s.add(v);B.acc=[...s];b.classList.toggle('on',s.has(v))}else{B[k]=v;$$('button',seg).forEach(x=>x.classList.toggle('on',x===b))} sfx.click(); builderPreview(); };
      seg.appendChild(b)})});
  syncBLang(); builderPreview();
  $('#builder').classList.add('open');$('#builderBackdrop').classList.add('open'); $('#builderBody').scrollTop=0;
}
function syncBLang(){const m=WLM[B.lang]||WLM.en;$('#bLangLbl').textContent=m.nat+(m.nat!==m.en?' · '+m.en:'');$('#bLangCode').textContent=m.bcp;$('#bAccField').style.display=B.lang==='en'?'':'none'}
$('#bLangBtn').onclick=()=>{sfx.click();openLangPicker(B.lang,false,v=>{B.lang=v;syncBLang();builderPreview()})};
/* All-languages picker (searchable) */
let LP_CB=null,LP_CUR='',LP_AUTO=false;
function openLangPicker(curv,allowAuto,cb){LP_CB=cb;LP_CUR=curv;LP_AUTO=allowAuto;$('#langSearch').value='';renderLangList('');
  $('#langSheet').classList.add('open');$('#langBackdrop').classList.add('open');
  setTimeout(()=>{const on=$('#langList .lp-item.on');if(on)on.scrollIntoView({block:'center'})},80)}
function closeLangPicker(){$('#langSheet').classList.remove('open');$('#langBackdrop').classList.remove('open');try{$('#langSearch').blur()}catch(e){}}
function renderLangList(q){q=(q||'').trim().toLowerCase();const L=$('#langList');L.innerHTML='';
  let rows=WL.slice(); if(LP_AUTO)rows=[['auto',t('auto_lang'),'','']].concat(rows);
  const hit=rows.filter(r=>!q||(r[1]+' '+r[2]+' '+r[3]+' '+r[0]).toLowerCase().includes(q));
  hit.forEach(r=>{const b=document.createElement('button');b.type='button';b.className='lp-item'+(r[0]===LP_CUR?' on':'');b.dataset.lang=r[0];
    b.innerHTML=r[0]==='auto'?'<span class="lp-n">'+esc(r[1])+'</span>':'<span class="lp-n" dir="auto">'+esc(r[2])+'</span><span class="lp-e">'+esc(r[1])+'</span><code>'+r[3]+'</code>';
    b.insertAdjacentHTML('beforeend','<i class="lp-ck"></i>');
    b.onclick=()=>{sfx.click();closeLangPicker();LP_CB&&LP_CB(r[0])};L.appendChild(b)});
  if(!hit.length)L.innerHTML='<div class="lp-none">'+esc(t('no_match'))+'</div>';
  $('#langCount').textContent=WL.length;}
$('#langSearch').oninput=e=>renderLangList(e.target.value);
$('#langClose').onclick=()=>{sfx.click();closeLangPicker()}; $('#langBackdrop').onclick=closeLangPicker;
function closeBuilder(){$('#builder').classList.remove('open');$('#builderBackdrop').classList.remove('open')}
function syncSliders(){$('#bPitchV').textContent=(+$('#bPitch').value).toFixed(2);$('#bRateV').textContent=(+$('#bRate').value).toFixed(2)}
$('#bPitch').oninput=()=>{B.pitch=+$('#bPitch').value;syncSliders()}; $('#bRate').oninput=()=>{B.rate=+$('#bRate').value;syncSliders()};
function builderPreview(){
  const base=presetFor(B); const tmp={custom:true,base};
  $('#bPhoto').style.backgroundImage='url(./assets/bg/'+B.bg+'_s.jpg)';
  $('#bPhoto').innerHTML='<img src="'+tileImg(tmp).replace('tile.jpg','cut.webp')+'" alt="">';
  $('#bBadges').innerHTML=[B.hair,B.clothes].concat(B.acc||[]).filter(Boolean).map(x=>'<i>'+esc(OPTL(x))+'</i>').join('')+'<i class="v">'+esc(langName(B.lang))+'</i>';
}
$('#builderClose').onclick=()=>{sfx.click();closeBuilder()}; $('#builderBackdrop').onclick=closeBuilder;
$('#bTest').onclick=()=>{ unlockSpeech(); readBuilderText(); const c=Object.assign({custom:true,base:presetFor(B)},B,{name:B.name||t('custom_short')});
  speak(sampleLine(c),c,null); pulseAura(2200); };
function readBuilderText(){B.name=$('#bName').value.trim();B.look=$('#bLook').value.trim();B.persona=$('#bPersona').value.trim();B.pitch=+$('#bPitch').value;B.rate=+$('#bRate').value}
$('#bSave').onclick=()=>{
  readBuilderText(); const base=presetFor(B);
  let c;
  if(editing){c=CUSTOMS.find(x=>x.id===editing.id); Object.assign(c,B,{base});}
  else{c=Object.assign({},B,{id:'c_'+Date.now().toString(36),custom:true,kind:'custom',base,born:Date.now(),pop:5000}); CUSTOMS.push(c); USAGE[c.id]=0;}
  if(!c.name)c.name=(c.g==='male'?'Ari':'Noa');
  lsSet('xcall_custom_chars2',CUSTOMS); cur=c; lsSet('xcall_cur',c.id);
  sfx.chime(); closeBuilder(); buildChars(); unlockSpeech(); toast(t('saved')+' - '+c.name);
  setTimeout(()=>openLive(true),280);
};
$('#bDelete').onclick=()=>{ if(!editing)return; CUSTOMS=CUSTOMS.filter(x=>x.id!==editing.id); lsSet('xcall_custom_chars2',CUSTOMS); if(cur.id===editing.id)cur=CHARS[0]; closeBuilder(); buildChars(); sfx.end(); };


/* ================= real calls: contacts + app launchers ================= */
let CONTACTS=lsGet('xcall_contacts',[]); if(!Array.isArray(CONTACTS))CONTACTS=[];
const digits=s=>String(s||'').replace(/[^\d+]/g,'').replace(/(?!^)\+/g,'');
const plainDigits=s=>String(s||'').replace(/\D/g,'');
function linksFor(c){
  const L=[]; const ph=digits(c.phone), wa=plainDigits(c.wa||c.phone), em=(c.email||'').trim(), x=(c.x||'').trim().replace(/^@/,''), tg=(c.tg||'').trim().replace(/^@/,''), zm=(c.zoom||'').trim(), tm=(c.skype||'').trim()||em;
  if(ph){L.push(['phone','tel:'+ph]);L.push(['ft','facetime:'+ph]);L.push(['fta','facetime-audio:'+ph]);}
  else if(em){L.push(['ft','facetime:'+em]);L.push(['fta','facetime-audio:'+em]);}
  if(wa)L.push(['wa','https://wa.me/'+wa]);
  if(x)L.push(['x','https://x.com/'+encodeURIComponent(x)]);
  if(tm)L.push(['teams','https://teams.microsoft.com/l/call/0/0?users='+encodeURIComponent(tm)]);
  if(zm)L.push(['zoom',/^https?:/i.test(zm)?zm:'https://zoom.us/j/'+plainDigits(zm)]);
  if(em)L.push(['meet','https://meet.google.com/new']);
  if(tg)L.push(['tg','https://t.me/'+encodeURIComponent(tg)]);
  if(ph)L.push(['sms','sms:'+ph]);
  return L;
}
const MISSING=[['phone','cPhone','l_phone'],['x','cX','l_x'],['wa','cWa','l_wa'],['email','cEmail','l_meet'],['skype','cSkype','l_teams'],['zoom','cZoom','l_zoom']];
function launchBtn(k,href){const a=APPI[k];const ext=/^https?:/.test(href);
  return '<a class="launch" data-app="'+k+'" href="'+esc(href)+'"'+(ext?' target="_blank" rel="noopener"':'')+' style="--ac:'+a.c+'"><span class="li">'+a.svg+'</span><span class="ll">'+esc(t('l_'+k))+'</span></a>'}
function buildContacts(){
  const L=$('#contactList'); if(!L)return; L.innerHTML='';
  if(!CONTACTS.length){L.innerHTML='<div class="empty glass"><span class="ei">'+IC.user+'</span><p>'+esc(t('no_contacts'))+'</p></div>';return}
  CONTACTS.forEach((c,i)=>{
    const el=document.createElement('div'); el.className='contact glass';
    const ini=(c.name||'?').trim().split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
    const links=linksFor(c);
    const has=k=>k==='email'?!!c.email:k==='wa'?!!(c.wa||c.phone):!!c[k];
    const miss=MISSING.filter(([k])=>!has(k)).slice(0,3);
    el.innerHTML='<div class="c-top"><span class="c-av">'+esc(ini)+'</span><div class="c-txt"><strong class="sheen">'+esc(c.name||'-')+'</strong><span>'+esc([c.phone,c.x&&('@'+c.x.replace(/^@/,'')),c.email].filter(Boolean).join('  ·  '))+'</span></div><button class="glass-btn icon-only sm c-edit" aria-label="Edit">'+IC.edit+'</button></div>'+
      '<div class="launchers">'+links.map(([k,h])=>launchBtn(k,h)).join('')+miss.map(([k,f,l])=>'<button class="launch add" data-f="'+f+'"><span class="li">'+IC.plus+'</span><span class="ll">'+esc(t(l))+'</span></button>').join('')+'</div>';
    $('.c-edit',el).onclick=()=>{sfx.click();openContact(i)};
    $$('.launch.add',el).forEach(b=>b.onclick=()=>{sfx.click();openContact(i,b.dataset.f)});
    $$('a.launch',el).forEach(a=>a.addEventListener('click',()=>{sfx.connect()}));
    L.appendChild(el);
  });
}
function buildQuick(){
  const box=$('#quickLaunch'); if(!box)return; const n=digits($('#quickNum').value);
  const items=[['phone','tel:'],['ft','facetime:'],['fta','facetime-audio:'],['wa','https://wa.me/'],['sms','sms:']];
  box.innerHTML=items.map(([k,p])=>n?launchBtn(k,p+(k==='wa'?plainDigits(n):n)):'<button class="launch off" data-app="'+k+'" style="--ac:'+APPI[k].c+'"><span class="li">'+APPI[k].svg+'</span><span class="ll">'+esc(t('l_'+k))+'</span></button>').join('');
  $$('.launch.off',box).forEach(b=>b.onclick=()=>{toast(t('need_number'));$('#quickNum').focus()});
  $$('a.launch',box).forEach(a=>a.addEventListener('click',()=>{sfx.connect();lsSet('xcall_quick',$('#quickNum').value)}));
}
$('#quickNum').value=lsGet('xcall_quick','');
$('#quickNum').addEventListener('input',buildQuick);
let editingContact=-1;
const CF=['cName','cPhone','cWa','cX','cEmail','cTg','cZoom','cSkype'], CK=['name','phone','wa','x','email','tg','zoom','skype'];
function openContact(i,focus){
  editingContact=i; const c=i>=0?CONTACTS[i]:{}; CF.forEach((f,j)=>$('#'+f).value=c[CK[j]]||'');
  $('#cDelete').style.display=i>=0?'':'none';
  $('#contactSheet').classList.add('open');$('#contactBackdrop').classList.add('open');
  setTimeout(()=>{const f=$('#'+(focus||'cName'));f&&f.focus()},380);
}
function closeContact(){$('#contactSheet').classList.remove('open');$('#contactBackdrop').classList.remove('open')}
$('#addContact').onclick=()=>{sfx.open();openContact(-1)};
$('#contactClose').onclick=()=>{sfx.click();closeContact()}; $('#contactBackdrop').onclick=closeContact;
$('#cSave').onclick=()=>{const c={};CF.forEach((f,j)=>c[CK[j]]=$('#'+f).value.trim()); if(!c.name)c.name=c.phone||c.x||c.email||'Contact';
  if(editingContact>=0)CONTACTS[editingContact]=c; else CONTACTS.unshift(c); lsSet('xcall_contacts',CONTACTS); closeContact(); buildContacts(); sfx.chime(); toast(t('saved'))};
$('#cDelete').onclick=()=>{if(editingContact<0)return;CONTACTS.splice(editingContact,1);lsSet('xcall_contacts',CONTACTS);closeContact();buildContacts();sfx.end()};


/* ================= live stage: real video character composited into the room ================= */
const stage=$('#stage'), cv=$('#charCanvas'), stillEl=$('#charStill'), bgImg=$('#bgImg'), bgFx=$('#bgFx');
const mkVid=()=>{const v=document.createElement('video');v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');v.setAttribute('muted','');v.preload='auto';v.crossOrigin='anonymous';return v};
const vidIdle=mkVid(), vidTalk=mkVid();
let gl=null, P=null, U={}, texI=null, texT=null, texBg=null, texStill=null, glOK=false, stillImg=null, mediaMode='still';
const LIGHT={
 apartment:{tint:[1.04,.88,.72],expo:.84,lc:[.42,.58,1],lp:[1.05,.42],la:.16,fx:'tv'},
 window:{tint:[1.05,.99,.9],expo:1.04,lc:[1,.86,.62],lp:[-.05,.25],la:.18,fx:'leaf'},
 balcony:{tint:[.8,.86,1.06],expo:.78,lc:[1,.74,.48],lp:[-.1,.45],la:.2,fx:'shimmer'},
 cafe:{tint:[1.06,.92,.76],expo:.97,lc:[1,.82,.56],lp:[-.05,.3],la:.14,fx:'pass'},
 studio:{tint:[.9,.88,1.06],expo:.9,lc:[.62,.52,1],lp:[1.08,.3],la:.26,fx:'rim'},
 car:{tint:[.86,.82,.92],expo:.7,lc:[1,.62,.3],lp:[1.2,.4],la:0,fx:'street'},
 upload:{tint:[1,1,1],expo:.95,lc:[1,1,1],lp:[1,.4],la:0,fx:null}};
const VS='attribute vec2 p;varying vec2 v;uniform vec4 uR;void main(){v=p;vec2 q=uR.xy+p*uR.zw;gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.);}';
const FS='precision mediump float;varying vec2 v;uniform sampler2D t0,t1,tB;uniform float uMix,uStk,uTime,uLeaf,uLA,uExpo,uWrap;uniform vec3 uTint,uLC,uAvg;uniform vec2 uLP,uPx;uniform highp vec4 uR;'+
 'vec4 sm(sampler2D t,vec2 uv){uv=clamp(uv,0.,1.);if(uStk>.5){vec3 c=texture2D(t,vec2(uv.x,uv.y*.5)).rgb;float a=texture2D(t,vec2(uv.x,.5+uv.y*.5)).r;return vec4(c,a);}return texture2D(t,uv);}'+
 'vec4 sd(vec2 uv){if(uMix<.5)return sm(t0,uv);return sm(t1,uv);}'+
 'void main(){vec4 s=mix(sm(t0,v),sm(t1,v),uMix);'+
 /* choke: eroded alpha from a ring ~1.5px in */
 'vec2 o=uPx;float amin=min(min(sd(v+vec2(o.x,0.)).a,sd(v-vec2(o.x,0.)).a),min(sd(v+vec2(0.,o.y)).a,sd(v-vec2(0.,o.y)).a));'+
 'float ar=min(s.a,amin);float a=smoothstep(.3,.96,ar)*smoothstep(0.,.07,v.x)*smoothstep(1.,.93,v.x)*smoothstep(0.,.03,v.y);'+
 /* colour decontamination: solid interior colour from two rings (3px and 7px), alpha^4 weighted */
 'vec4 acc=vec4(s.rgb*pow(s.a,4.),pow(s.a,4.));'+
 'for(int k=0;k<8;k++){float an=float(k)*.785398;vec2 dir=vec2(cos(an),sin(an));'+
 ' vec4 q1=sd(v+dir*o*2.2);float w1=q1.a*q1.a*q1.a*q1.a;acc+=vec4(q1.rgb*w1,w1);'+
 ' vec4 q2=sd(v+dir*o*5.2);float w2=q2.a*q2.a*q2.a*q2.a;acc+=vec4(q2.rgb*w2,w2);}'+
 'vec3 ic=acc.a>.02?acc.rgb/acc.a:s.rgb;'+
 'float e=1.-smoothstep(.45,.995,s.a);'+
 'float li=dot(ic,vec3(.3,.59,.11)),ls=dot(s.rgb,vec3(.3,.59,.11));vec3 c=s.rgb;if(ls>li){c*=mix(1.,li/max(ls,.001),e);}c=mix(c,mix(min(c,ic),ic*min(1.,ls/max(li,.001)),.5),e);c*=1.-e*.18;'+
 'vec2 sp=uR.xy+v*uR.zw;vec3 bg=texture2D(tB,clamp(sp,0.,1.)).rgb;'+
 'c*=uExpo;c=mix(c,c*uTint,.55);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.94);'+
 'float lb=dot(bg,vec3(.3,.59,.11));vec3 wrap=bg*(min(l,lb)/max(lb,.001));c=mix(c,wrap,e*uWrap);'+
 'c=mix(c,c*uAvg,.12);'+
 'float d=distance(sp,uLP);c+=uLC*uLA*smoothstep(1.1,.0,d)*smoothstep(.35,.95,s.a)*.9;'+
 'if(uLeaf>0.){float n=sin(sp.x*21.+uTime*.6+sin(sp.y*9.+uTime*.4)*1.7)*sin(sp.y*15.-uTime*.45)+.5*sin((sp.x+sp.y)*33.+uTime*.9);c*=1.-uLeaf*smoothstep(.15,.95,n)*.28*smoothstep(.95,.2,sp.x);}'+
 'c=clamp(c,0.,1.);gl_FragColor=vec4(c*a,a);}';
function initGL(){
  try{ gl=cv.getContext('webgl',{premultipliedAlpha:true,alpha:true,antialias:false,preserveDrawingBuffer:false})||cv.getContext('experimental-webgl'); }catch(e){gl=null}
  if(!gl)return false;
  const sh=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.warn(gl.getShaderInfoLog(s));return null}return s};
  const vs=sh(gl.VERTEX_SHADER,VS), fs=sh(gl.FRAGMENT_SHADER,FS); if(!vs||!fs)return false;
  P=gl.createProgram();gl.attachShader(P,vs);gl.attachShader(P,fs);gl.linkProgram(P); if(!gl.getProgramParameter(P,gl.LINK_STATUS))return false;
  gl.useProgram(P);
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(P,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  ['uR','uMix','uStk','uTime','uLeaf','uLA','uExpo','uWrap','uTint','uLC','uLP','uPx','uAvg','t0','t1','tB'].forEach(n=>U[n]=gl.getUniformLocation(P,n));
  const mk=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));return t};
  texI=mk();texT=mk();texBg=mk();texStill=mk();
  gl.uniform1i(U.t0,0);gl.uniform1i(U.t1,1);gl.uniform1i(U.tB,2);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  return true;
}
function upload(tex,src,unit){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src)}catch(e){}}
let W=0,H=0,DPR=1;
function sizeCanvases(){ const r=stage.getBoundingClientRect(); W=r.width;H=r.height; if(!W||!H)return; DPR=Math.min(devicePixelRatio||1,2);
  cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR); auraCv.width=Math.round(W*DPR);auraCv.height=Math.round(H*DPR); bgLow(); }
/* tiny blurred copy of the visible background, used for light wrap / colour spill */
const lowC=document.createElement('canvas'); let bgAvg=[1,1,1];
function bgLow(){ if(!gl||!bgImg.naturalWidth||!W)return; const w=24,h=Math.max(8,Math.round(24*H/W)); lowC.width=w;lowC.height=h; const x=lowC.getContext('2d');
  const iw=bgImg.naturalWidth,ih=bgImg.naturalHeight, s=Math.max(W/iw,H/ih), sw=W/s, sh=H/s; x.drawImage(bgImg,(iw-sw)/2,(ih-sh)/2,sw,sh,0,0,w,h);
  try{const d=x.getImageData(0,0,w,h).data;let r=0,g=0,b=0;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2]}const n=d.length/4,m=(r+g+b)/(3*n)||1;bgAvg=[r/n/m,g/n/m,b/n/m]}catch(e){}
  upload(texBg,lowC,2); }
/* framing: place the 3:4 source so the face sits naturally and the cut edge is always below the screen */
const FR={face:{k:2.0,y:.37},shoulders:{k:1.32,y:.38},medium:{k:1.02,y:.42}};
let rect=null;
function targetRect(){ const land=W>H, f=FR[framing]||FR.shoulders; let sw,sh;
  if(land){sh=H*f.k*.98;sw=sh*.75}else{sw=W*f.k;sh=sw*4/3; if(sh<H*.62){sh=H*.62;sw=sh*.75}}
  const fx=land?(document.querySelector('.chat-panel.open')?.5:.34):.5;
  let x=W*fx-sw*.5, y=H*(land?f.y+.05:f.y)-sh*.40; if(y+sh<H+2)y=H+2-sh; return [x,y,sw,sh]; }
/* scene */
function setBg(k,silent){ bgKey=k; lsSet('xcall_bg',k); stage.dataset.bg=k; const src=bgSrc(k);
  bgImg.onload=()=>{bgLow()}; bgImg.src=src; buildBgPicker(); if(callState==='live')roomTone(true,k); if(!silent)sfx.click(); }
function setMotion(m){S.motion=m;save();stage.classList.toggle('static',m==='static');buildTray()}
function setFraming(f){framing=f;S.framing=f;save();buildTray()}
function buildBgPicker(){ const el=$('#bgPicker'); if(!el)return; el.innerHTML='';
  BGS.concat(['upload']).forEach(k=>{const b=document.createElement('button');b.className='bgt'+(k===bgKey?' on':'');b.dataset.bg=k;
    b.innerHTML=(k==='upload'?(lsGet('xcall_bg_upload','')?'<img src="'+lsGet('xcall_bg_upload','')+'" alt="">':'<span class="up">'+IC.image+'</span>'):'<img src="'+bgThumb(k)+'" alt="">')+'<em>'+esc(t('bg_'+k))+'</em>';
    b.onclick=()=>{ if(k==='upload'&&(!lsGet('xcall_bg_upload','')||bgKey==='upload')){$('#bgUpload').click();return} setBg(k)}; el.appendChild(b)});
}
$('#bgUpload').onchange=e=>{const f=e.target.files&&e.target.files[0]; if(!f)return; const im=new Image(); const u=URL.createObjectURL(f);
  im.onload=()=>{const c=document.createElement('canvas');const s=Math.min(1,1280/Math.max(im.width,im.height));c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    lsSet('xcall_bg_upload',c.toDataURL('image/jpeg',.82));URL.revokeObjectURL(u);setBg('upload')}; im.src=u; e.target.value=''};
function buildTray(){
  const mk=(id,items,get,set,lab)=>{const el=$(id);if(!el)return;el.innerHTML='';items.forEach(v=>{const b=document.createElement('button');b.textContent=t(lab(v));b.classList.toggle('on',get()===v);
    b.onclick=()=>{set(v);sfx.click()};el.appendChild(b)})};
  mk('#framingPills',['face','shoulders','medium'],()=>framing,setFraming,v=>'f_'+v);
  mk('#motionPills',['static','live'],()=>S.motion,setMotion,v=>'m_'+v);
  buildBgPicker();
  const rb=$('#reactBar'); if(rb&&!rb.children.length){REACTS.forEach(([k,c])=>{const b=document.createElement('button');b.className='orb '+c;b.innerHTML=ORB[k];b.setAttribute('aria-label',k);b.onclick=()=>fireReaction(k,c,b);rb.appendChild(b)})}
}
function loadCharMedia(){
  const c=cur; mediaMode='still';
  stillEl.src=cutImg(c); stillEl.classList.add('show');
  $('#voiceAv').src=tileImg(c);
  stillImg=new Image(); stillImg.onload=()=>{ if(gl){upload(texStill,stillImg,0)} if(mediaMode==='still')stillEl.classList.toggle('show',!glOK&&!ok2D) }; stillImg.src=cutImg(c);
  vidIdle.removeAttribute('src');vidTalk.removeAttribute('src');
  if(isHuman(c)){ vidIdle.src=vidSrc(c,'idle'); vidTalk.src=vidSrc(c,'talk'); vidIdle.load(); vidTalk.load();
    const pl=()=>{vidIdle.play().catch(()=>{});vidTalk.play().catch(()=>{})}; pl();
    vidIdle.oncanplay=()=>{ if(isHuman(cur)){mediaMode='video';pl()} }; }
}
function updateLiveTexts(){
  if(!$('#liveName'))return;
  $('#liveName').textContent=nameOf(cur);
  $('#liveMeta').textContent=descOf(cur)+(cur.custom&&cur.clothes?' - '+OPTL(cur.clothes):'');
  $('#modeTag').textContent=t(S.mode);
  $('#brainTag').textContent=S.brain==='local'?'AI · on-device':'AI';
}
/* micro-motion + render loop */
let lastLiveT=-1, liveSeen=-9999, nodAt=-9, fTick=0, rafId=0, mixV=0, energy=0, boost=0, t0=performance.now(), last=t0, frozenT=0, sweep=-1, nextSweep=2, attentive=0;
function frame(now){
  rafId=requestAnimationFrame(frame); if(active!=='live')return;
  const dt=Math.min(.05,(now-last)/1000); last=now; const tt=(now-t0)/1000; const live=S.motion!=='static';
  if(!W)sizeCanvases();
  const target=speakingNow?1:0; mixV+=(target-mixV)*Math.min(1,dt*(target?9:5));
  energy*=Math.pow(.02,dt); if(speakingNow)energy=Math.max(energy,.35+.25*Math.abs(Math.sin(tt*7.3))*Math.abs(Math.sin(tt*2.9+1)));
  if(boost>0){boost-=dt*1000;energy=Math.max(energy,.6)}
  attentive+=((listening?1:0)-attentive)*Math.min(1,dt*2);
  const L=LIGHT[bgKey]||LIGHT.apartment; let la=L.la, lp=L.lp.slice(), leaf=0;
  const T2=live?tt:frozenT;
  if(L.fx==='tv'){ la=live?L.la*(.55+.3*Math.sin(tt*1.7)+.25*Math.sin(tt*7.1+Math.sin(tt*.9)*3)+(Math.random()<.04?.35:0)):L.la*.7; bgFx.style.opacity=(la/L.la*.9).toFixed(3); }
  else if(L.fx==='leaf'){ leaf=.9; }
  else if(L.fx==='street'||L.fx==='pass'){ if(live){ if(sweep<0&&tt>nextSweep){sweep=0} if(sweep>=0){sweep+=dt/(L.fx==='street'?1.5:4);lp=[1.35-sweep*1.7,.42];la=(L.fx==='street'?.42:.16)*Math.sin(Math.min(1,sweep)*Math.PI);
      bgFx.style.transform='translateX('+((1-sweep*1.7)*100).toFixed(1)+'%)';bgFx.style.opacity=Math.sin(Math.min(1,sweep)*Math.PI).toFixed(3);
      if(sweep>=1){sweep=-1;nextSweep=tt+(L.fx==='street'?2.2+Math.random()*3.5:7+Math.random()*5)}} else {bgFx.style.opacity='0'} } else {la=L.fx==='street'?.12:.06;lp=[1,.42];bgFx.style.opacity='0'} }
  else if(L.fx==='shimmer'){ la=L.la*(live?.85+.15*Math.sin(tt*.8):.9); }
  else if(L.fx==='rim'){ la=L.la*(live?.9+.1*Math.sin(tt*.5):1); }
  /* camera drift (live) - parallax: room moves less than the person */
  const dx=live?Math.sin(tt*.31)*3+Math.sin(tt*.77)*1.2:0, dy=live?Math.cos(tt*.23)*2:0;
  $('#bgLayer').style.transform='translate3d('+(dx*.35).toFixed(2)+'px,'+(dy*.3).toFixed(2)+'px,0) scale(1.06)';
  let tr=targetRect(); if(!rect)rect=tr; rect=rect.map((v,i)=>v+(tr[i]-v)*Math.min(1,dt*4));
  let [x,y,w,h]=rect;
  /* stills: procedural breathing + sway; videos already carry real micro-motion */
  if(mediaMode!=='video'){ const br=1+Math.sin(tt*1.15)*.006+energy*.006; const sw=Math.sin(tt*.5)*w*.004; x+=sw-(w*br-w)/2; y+=-(h*br-h)*.75+Math.sin(tt*1.15)*1.2; w*=br; h*=br; }
  if(mediaMode==='video'&&live){ const br=1+Math.sin(tt*1.05)*.0028; x-=(w*br-w)/2; y-=(h*br-h)*.6; w*=br; h*=br; }
  { const ne=Math.max(0,1-(tt-nodAt)/1.15); if(ne>0&&ne<1)y+=Math.sin((1-ne)*Math.PI*2)*ne*h*.0065; }
  const lean=1+attentive*.012+mixV*.008*(live?1:0); x-=(w*lean-w)/2; y-=(h*lean-h)*.35; w*=lean; h*=lean;
  { const tilt=live?(Math.sin(tt*.41)*.32+Math.sin(tt*.97+1.3)*.12+attentive*.35*Math.sin(tt*.6)):0; const tf='rotate('+tilt.toFixed(3)+'deg)', to=(x+w*.5+dx).toFixed(1)+'px '+(y+h*.36+dy).toFixed(1)+'px';
    cv.style.transformOrigin=to; cv.style.transform=tf; if(c2d){c2d.style.transformOrigin=to;c2d.style.transform=tf} }
  x+=dx; y+=dy;
  stillEl.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';
  if(glOK){
    const vidReady=mediaMode==='video'&&vidIdle.readyState>=2;
    gl.viewport(0,0,cv.width,cv.height); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
    if(vidReady){ upload(texI,vidIdle,0); if(vidTalk.readyState>=2)upload(texT,vidTalk,1); else {gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texI)} gl.uniform1f(U.uStk,1); gl.uniform1f(U.uMix,vidTalk.readyState>=2?mixV:0); }
    else { gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texStill);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texStill);gl.uniform1f(U.uStk,0);gl.uniform1f(U.uMix,0); }
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,texBg);
    gl.uniform4f(U.uR,x/W,y/H,w/W,h/H); gl.uniform1f(U.uTime,T2); gl.uniform1f(U.uLeaf,leaf); gl.uniform1f(U.uLA,la); gl.uniform1f(U.uExpo,L.expo);
    { const sw=vidReady?(vidIdle.videoWidth||480):(stillImg&&stillImg.naturalWidth||600), shh=vidReady?((vidIdle.videoHeight||1280)/2):(stillImg&&stillImg.naturalHeight||800); gl.uniform2f(U.uPx,1.4/sw,1.4/shh); }
    gl.uniform1f(U.uWrap,.42); gl.uniform3f(U.uAvg,bgAvg[0],bgAvg[1],bgAvg[2]);
    const tint=L.tint.map((v,i)=>v*.6+bgAvg[i]*.4); gl.uniform3f(U.uTint,tint[0],tint[1],tint[2]); gl.uniform3f(U.uLC,L.lc[0],L.lc[1],L.lc[2]); gl.uniform2f(U.uLP,lp[0],lp[1]);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    stillEl.classList.toggle('show',false);
  }
  else if(ok2D){ draw2D(x,y,w,h,L,la,lp); stillEl.classList.toggle('show',false); }
  if(live)frozenT=tt;
  if((++fTick%12)===0){ placeCaps(); { const li=$('#liveInd'); if(li){ const vt=vidIdle.currentTime; const adv=mediaMode==='video'&&!vidIdle.paused&&vt!==lastLiveT; lastLiveT=vt; if(adv)liveSeen=now; li.classList.toggle('on',now-liveSeen<900) } } if(callState!=='idle'&&mediaMode==='video'){ if(vidIdle.paused)vidIdle.play().catch(()=>{}); if(vidTalk.paused)vidTalk.play().catch(()=>{}) } }
  drawAura(tt,x,y,w,h);
  const vo=$('#voiceOrb'); if(S.mode==='voice')vo.style.setProperty('--e',energy.toFixed(3));
}
/* Canvas 2D fallback (no WebGL): live alpha-matted video, so characters never freeze on a still */
let ok2D=false, c2d=null, x2d=null, fcI=null, fcT=null, mkC=null, mkX=null; const lastVT=new Map();
const FORCE2D=/[?&]nogl=1/.test(location.search);
function init2D(){ try{ c2d=document.createElement('canvas'); c2d.className='char-canvas c2d'; cv.after(c2d); x2d=c2d.getContext('2d'); if(!x2d)return false;
  const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}; fcI=mk(360,480); fcT=mk(360,480); mkC=mk(360,480); mkX=mkC.getContext('2d',{willReadFrequently:true}); cv.style.display='none'; return true }catch(e){return false} }
const dsC=document.createElement('canvas'); dsC.width=45; dsC.height=60; const dsX=dsC.getContext('2d',{willReadFrequently:true});
function comp2D(v,fc){ const vw=v.videoWidth, vh=v.videoHeight/2; if(!vw||!vh)return false; if(lastVT.get(fc)===v.currentTime)return true; lastVT.set(fc,v.currentTime);
  const fx=fc.getContext('2d',{willReadFrequently:true}); fx.globalCompositeOperation='copy'; fx.drawImage(v,0,0,vw,vh,0,0,fc.width,fc.height);
  if(mkC.width!==fc.width){mkC.width=fc.width;mkC.height=fc.height}
  mkX.globalCompositeOperation='copy'; mkX.filter='blur(0.6px)'; mkX.drawImage(v,0,vh,vw,vh,0,0,mkC.width,mkC.height); mkX.filter='none';
  const md=mkX.getImageData(0,0,mkC.width,mkC.height).data, im=fx.getImageData(0,0,fc.width,fc.height), d=im.data, FW=fc.width, FH=fc.height;
  for(let i=0;i<d.length;i+=4){ const m=md[i]; let a=(m-56)*1.45; a=a<0?0:a>255?255:a; const w=m/255; d[i+3]=m*w*w*w>12?255*w*w*w*w:0; }
  fx.putImageData(im,0,0); dsX.globalCompositeOperation='copy'; dsX.drawImage(fc,0,0,dsC.width,dsC.height); const ds=dsX.getImageData(0,0,dsC.width,dsC.height).data;
  const sx=dsC.width/FW, sy=dsC.height/FH, tr=bgAvg[0], tg=bgAvg[1], tb=bgAvg[2];
  for(let y=0,i=0;y<FH;y++){ const yy=Math.min(dsC.height-1,(y*sy)|0)*dsC.width; for(let x=0;x<FW;x++,i+=4){ const m=md[i]; let a=(m-84)*1.62; a=a<0?0:a>255?255:a; d[i+3]=a;
    if(a>0&&m<250){ const j=(yy+Math.min(dsC.width-1,(x*sx)|0))*4; let r=d[i],g=d[i+1],b=d[i+2]; if(ds[j+3]>8){ const ir=ds[j],ig=ds[j+1],ib=ds[j+2]; const e=1-m/250;
        const li=ir*.3+ig*.59+ib*.11, ls=r*.3+g*.59+b*.11; if(ls>li){const s=1-e+e*li/Math.max(ls,1);r*=s;g*=s;b*=s}
        r=r+(Math.min(r,ir)-r)*e; g=g+(Math.min(g,ig)-g)*e; b=b+(Math.min(b,ib)-b)*e; const k=1-e*.18; d[i]=r*k*(1-e*.2+e*.2*tr); d[i+1]=g*k*(1-e*.2+e*.2*tg); d[i+2]=b*k*(1-e*.2+e*.2*tb); } } } }
  fx.putImageData(im,0,0); return true }
function draw2D(x,y,w,h,L,la,lp){ if(c2d.width!==cv.width||c2d.height!==cv.height){c2d.width=cv.width;c2d.height=cv.height}
  const X=x2d; X.setTransform(DPR,0,0,DPR,0,0); X.clearRect(0,0,W,H); X.globalAlpha=1; X.globalCompositeOperation='source-over';
  const vr=mediaMode==='video'&&vidIdle.readyState>=2;
  if(vr){ if(comp2D(vidIdle,fcI))X.drawImage(fcI,x,y,w,h); if(mixV>.02&&vidTalk.readyState>=2&&comp2D(vidTalk,fcT)){X.globalAlpha=Math.min(1,mixV);X.drawImage(fcT,x,y,w,h);X.globalAlpha=1} }
  else if(stillImg&&stillImg.naturalWidth){ X.drawImage(stillImg,x,y,w,h) } else return;
  X.globalCompositeOperation='source-atop';
  const tn=L.tint.map((v,i)=>Math.round(Math.max(0,Math.min(255,255*(v*.6+bgAvg[i]*.4)*.82)))); X.fillStyle='rgba('+tn.join(',')+',.10)'; X.fillRect(0,0,W,H);
  if(la>0){ const g=X.createRadialGradient(lp[0]*W,lp[1]*H,0,lp[0]*W,lp[1]*H,Math.max(W,H)*1.1); const lc=L.lc.map(v=>Math.round(255*v)).join(','); g.addColorStop(0,'rgba('+lc+','+(la*.9).toFixed(3)+')'); g.addColorStop(1,'rgba('+lc+',0)'); X.fillStyle=g; X.fillRect(0,0,W,H) }
  X.globalCompositeOperation='source-over'; }
/* captions + voice state float right above the input bar (or the reactions bar), never over the face or the name tag */
function placeCaps(){ const cp=$('#captions'), tb=$('#talkBar'); if(!cp||!tb)return; const tr=tb.getBoundingClientRect(), sr=stage.getBoundingClientRect(); if(!tr.width||!sr.width)return;
  let top=tr.top; const rb=$('#reactBar'); if(rb&&!rb.classList.contains('hide')){const r2=rb.getBoundingClientRect(); if(r2.height&&r2.top<top)top=r2.top}
  cp.style.left=(tr.left-sr.left)+'px'; cp.style.right='auto'; cp.style.width=tr.width+'px'; cp.style.bottom=(sr.bottom-top+10)+'px'; }
window.addEventListener('resize',()=>setTimeout(placeCaps,60));
/* Live Voice Aura: soft glow + waveform that breathes with the voice (never covers the face) */
const auraCv=$('#aura'), g2=auraCv.getContext('2d');
function drawAura(tt,x,y,w,h){ g2.setTransform(DPR,0,0,DPR,0,0); g2.clearRect(0,0,W,H); if(!S.aura)return;
  const e=energy; if(e<.02&&!listening)return;
  const col=listening?'110,240,190':'120,160,255', hh=H*.16; const gr=g2.createLinearGradient(0,H,0,H-hh);
  gr.addColorStop(0,'rgba('+col+','+(.16*e+(listening?.06:0)).toFixed(3)+')');gr.addColorStop(1,'rgba('+col+',0)');
  g2.fillStyle=gr;g2.fillRect(0,H-hh,W,hh);
}
function pulseAura(ms){boost=ms}


/* ================= voice: speech out ================= */
const SS=window.speechSynthesis||null; let voices=[];
const loadVoices=()=>{try{voices=SS?SS.getVoices():[]}catch(e){voices=[]}}; if(SS){loadVoices();try{SS.onvoiceschanged=loadVoices}catch(e){}}
const LOC=Object.fromEntries(WL.map(r=>[r[0],r[3]])); LOC.en={auto:'en-US',us:'en-US',uk:'en-GB',au:'en-AU',ie:'en-IE',in:'en-IN'};
const locale=(l,acc)=>l==='en'?LOC.en[acc||'auto']||'en-US':(LOC[l]||'en-US');
const MALE=/nicolas|jacques|thomas|majed|tarik|hamed|ondrej|lee|aleksandr|milan|neel|rishi|tom|daniel|alex|fred|aaron|arthur|gordon|rishi|oliver|thomas|jorge|diego|juan|yuri|otoya|reed|eddy|rocko|ralph|albert|bruce|junior|david|mark|james|george|luca|maged|xander|martin|tom|carlos|guy|ryan|eric|andrew|brian|christopher/i;
const FEMALE=/lana|yelda|ioana|mariska|lesya|sinji|tingting|meijia|yuna|kanya|linh|damayanti|amira|nora|klara|alva|satu|zosia|melina|ewa|soumya|amelie|yuna|tünde|tunde_f|samantha|karen|moira|tessa|victoria|allison|ava|susan|zoe|kate|serena|fiona|veena|nicky|carmit|monica|paulina|amelie|audrey|marie|milena|kyoko|alice|anna|joana|luciana|helena|sara|ellen|flo|shelley|sandy|kathy|catherine|martha|laila|mei|zira|hazel|lekha|jenny|aria|emma|michelle|sonia|libby/i;
const NOVELTY=/bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|deranged|hysterical/i;
const ELOQ=/^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|fred|junior|ralph|kathy)\b/i;
const LALIAS={nb:['nb','no'],fil:['fil','tl'],he:['he','iw'],id:['id','in']};
const vScore=v=>{const n=v.name||'';return (/premium/i.test(n)?5:0)+(/enhanced/i.test(n)?4:0)+(/neural|natural|siri/i.test(n)?3:0)+(v.localService?.5:0)-(ELOQ.test(n)?3:0)-(/compact/i.test(n)?1:0)};
function pickVoice(c){ if(!voices.length)loadVoices(); const l=charLang(c), loc=locale(l,c.accent), lp=loc.split('-')[0].toLowerCase(), al=LALIAS[lp]||[lp];
  let list=voices.filter(v=>!NOVELTY.test(v.name||'')&&al.includes((v.lang||'').replace('_','-').toLowerCase().split('-')[0])); if(!list.length)return {v:null,mis:false,loc};
  const exact=list.filter(v=>v.lang.replace('_','-').toLowerCase()===loc.toLowerCase()); if(exact.length)list=exact;
  const g=c.g||BASE_OF(c).g; const want=g==='male'?MALE:g==='female'?FEMALE:null;
  let pool=want?list.filter(v=>want.test(v.name)):list; const mis=!!want&&!pool.length; if(!pool.length)pool=list;
  const best=Math.max(...pool.map(vScore)); pool=pool.filter(v=>vScore(v)>=best-.01);
  let h=0;for(const ch of String(c.id||c.name))h=(h*31+ch.charCodeAt(0))>>>0; return {v:pool[h%pool.length],mis,loc};
}
let speakingNow=false, speakTok=0, lastTTSLang='', ttsEngine='', LAT={ai:0,ttsStart:0,total:0,aiSrc:'',eng:''}, engDown={}, haltFn=null, lastRecStop=0, tUser=0, energyIv=null;
const SIL='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const mkAud=()=>{const a=new Audio();a.preload='auto';a.setAttribute('playsinline','');a.playsInline=true;return a};
const AUD=[mkAud(),mkAud()];
function duck(on){ try{ if(master&&ac)master.gain.setTargetAtTime(on?.3:.9,ac.currentTime,.06) }catch(e){} }
function haltVoice(){ speakTok++; const h=haltFn; haltFn=null; try{h&&h(false)}catch(e){} try{AUD.forEach(a=>{a.pause()})}catch(e){} try{SS&&(SS.speaking||SS.pending)&&SS.cancel()}catch(e){} clearInterval(energyIv); duck(false); }
function unlockSpeech(){ ctx(); try{ AUD.forEach(a=>{ if(a.dataset.u)return; a.dataset.u='1'; a.src=SIL; const p=a.play(); p&&p.catch&&p.catch(()=>{}) }) }catch(e){}
  try{ if(SS){ if(SS.paused)SS.resume(); if(!SS.speaking&&!speakingNow){const u=new SpeechSynthesisUtterance(' ');u.volume=0;SS.speak(u)} } }catch(e){} try{vidIdle.play().catch(()=>{});vidTalk.play().catch(()=>{})}catch(e){} }
const HQ_NAMES=/\b(ava|zoe|nicky|evan|samantha|allison|susan|serena|daniel|oliver|moira|karen|tessa|carmit)\b/i;
function bestLocal(c){ const {v}=pickVoice(c); if(!v)return null; const n=v.name||''; return (/premium|enhanced|siri|neural|natural/i.test(n))?v:null }
function engineFor(c){ const m=S.voice||'auto';
  if(m!=='device'){ if(S.elKey)return 'eleven'; if(S.brain==='key'&&S.apiKey)return S.provider==='openai'?'openai':'xai' }
  if(m==='device')return 'device'; if(m==='cloud')return 'google'; return bestLocal(c)?'device':'google' }
const GL={he:'iw',nb:'no',fil:'tl',zh:'zh-CN'};
function splitText(text){ const out=[]; const sents=text.match(/[^.!?。！？]+[.!?。！？]*\s*/g)||[text]; let cur='';
  const push=s=>{s=s.trim(); if(s)out.push(s)};
  for(let s of sents){ while(s.length>170){ let i=s.lastIndexOf(',',170); if(i<40)i=s.lastIndexOf(' ',170); if(i<20)i=170; if(cur){push(cur);cur=''} push(s.slice(0,i+1)); s=s.slice(i+1) }
    if((cur+s).length>170){push(cur);cur=s}else cur+=s }
  push(cur); return out.length?out:[text]; }
async function urlFor(kind,txt,c,lang){ const g=c.g||BASE_OF(c).g, male=g==='male';
  if(kind==='google'){ const l=(lang||'en').split('-')[0].toLowerCase(); return 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&ttsspeed=1&tl='+encodeURIComponent(GL[l]||l)+'&q='+encodeURIComponent(txt) }
  let r;
  if(kind==='openai') r=await fetch('https://api.openai.com/v1/audio/speech',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+S.apiKey},body:JSON.stringify({model:'gpt-4o-mini-tts',voice:male?'onyx':'nova',input:txt,response_format:'mp3'})});
  else if(kind==='xai') r=await fetch('https://api.x.ai/v1/tts',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+S.apiKey},body:JSON.stringify({text:txt,voice_id:male?'rex':'eve',language:(lang||'en').split('-')[0]})});
  else if(kind==='eleven') r=await fetch('https://api.elevenlabs.io/v1/text-to-speech/'+(male?'pNInz6obpgDQGcFmaJgB':'21m00Tcm4TlvDq8ikWAM')+'?output_format=mp3_44100_64',{method:'POST',headers:{'Content-Type':'application/json','xi-api-key':S.elKey},body:JSON.stringify({text:txt,model_id:'eleven_multilingual_v2'})});
  if(!r||!r.ok)throw new Error('tts '+(r&&r.status)); const b=await r.blob(); if(!b.size)throw new Error('empty'); return URL.createObjectURL(b); }
function playUrl(a,url,txt,base,c,mark,t0){ return new Promise(res=>{ let done=false, started=false, st=null;
  const fin=v=>{ if(done)return; done=true; clearTimeout(st); a.onended=a.onerror=a.onplaying=a.ontimeupdate=null; if(haltFn===fin)haltFn=null; res(v) };
  haltFn=fin; st=setTimeout(()=>{ if(!started){ try{a.pause()}catch(e){} fin(false) } },7000);
  const male=(c.g||BASE_OF(c).g)==='male'; const pr=Math.max(.75,Math.min(1.3,(c.rate||1)*(male?.92:1)));
  if(a.getAttribute('src')!==url){ a.src=url } try{ a.defaultPlaybackRate=pr; a.playbackRate=pr; a.preservesPitch=!male; a.webkitPreservesPitch=!male }catch(e){}
  a.volume=1; a.muted=false;
  a.onplaying=()=>{ if(!started){started=true; if(!LAT.ttsStart||t0){LAT.ttsStart=Math.round(performance.now()-t0); if(tUser)LAT.total=Math.round(performance.now()-tUser)}} };
  a.ontimeupdate=()=>{ if(a.duration>0){energy=1;mark(base+(a.currentTime/a.duration)*txt.length)} };
  a.onended=()=>fin(true); a.onerror=()=>fin(false);
  try{ const p=a.play(); if(p&&p.catch)p.catch(()=>fin(false)) }catch(e){ fin(false) } }) }
async function cloudSpeak(kind,chunks,offs,k0,tok,c,lang,mark,t0){ let k=k0; const pre={};
  const get=i=>pre[i]||(pre[i]=urlFor(kind,chunks[i],c,lang)); get(k);
  while(k<chunks.length){ if(tok!==speakTok)return -2; let url; try{url=await get(k)}catch(e){return k} if(tok!==speakTok)return -2;
    const a=AUD[k%2]; const nxt=k+1<chunks.length?get(k+1):null; if(nxt){nxt.then(u=>{ if(tok===speakTok){const b=AUD[(k+1)%2]; if(b.getAttribute('src')!==u){b.src=u;try{b.load()}catch(e){}}} }).catch(()=>{})}
    const ok=await playUrl(a,url,chunks[k],offs[k],c,mark,t0); if(tok!==speakTok)return -2; if(!ok)return k; k++; }
  return chunks.length }
function deviceSpeak(chunks,offs,k0,tok,c,mark,done,fakeOnly){ const {v,mis,loc}=pickVoice(c); lastTTSLang=(v&&v.lang)||loc||'en-US'; ttsEngine='device'; LAT.eng='device';
  const text=chunks.join(' ');
  if(!SS||fakeOnly){ let i=0; const est=Math.max(1400,text.length*68/(c.rate||1)); const iv=setInterval(()=>{ if(tok!==speakTok){clearInterval(iv);return} energy=1; mark(i*6); i++; if(i*6>text.length){clearInterval(iv);done()} },Math.max(120,est/(text.length/6))); return; }
  let k=k0, started=false;
  const next=()=>{ if(tok!==speakTok)return; if(k>=chunks.length){done();return} const idx=k++; const ch=chunks[idx], base=offs[idx];
    const u=new SpeechSynthesisUtterance(ch); if(v){u.voice=v;u.lang=v.lang}else u.lang=loc||'en-US'; u.rate=Math.max(.5,Math.min(1.4,(c.rate||1)*.96));
    u.pitch=Math.max(.1,Math.min(2,(c.pitch||1)*(mis&&(c.g||BASE_OF(c).g)==='male'?.72:mis?1.25:1))); lastTTSLang=u.lang; u.volume=1;
    u.onstart=()=>{started=true;if(!LAT.ttsStart){LAT.ttsStart=Math.round(performance.now()-tS);if(tUser)LAT.total=Math.round(performance.now()-tUser)}};
    u.onboundary=e=>{energy=1;mark(base+(e.charIndex||0))}; let ended=false; const fin=()=>{if(ended)return;ended=true;clearTimeout(sf);next()};
    u.onend=fin; u.onerror=fin; const sf=setTimeout(fin,ch.length*140/(c.rate||1)+4000);
    if(idx===k0){ setTimeout(()=>{ if(tok===speakTok&&!started&&speakingNow){ audioPill(true) } },1500) }
    try{ if(SS.paused)SS.resume(); SS.speak(u) }catch(e){fin()} };
  const tS=performance.now(); try{ if(SS.speaking||SS.pending){SS.cancel(); setTimeout(next,220)} else next() }catch(e){ next() } }
function audioPill(show){ tapPill(show,show?t('audio_muted'):'', 'audio') }
function speak(text,c,onEnd){
  const tok=++speakTok; const wasRec=!!rec||listening; stopListen(); const capB=$('#capBot'); const t0=performance.now(); LAT.ttsStart=0;
  const chunks=splitText(text), offs=[]; { let o=0; chunks.forEach(ch=>{offs.push(o);o+=ch.length+1}) }
  const words=text.split(/\s+/); if(capB&&S.caps){capB.innerHTML='<div class="cap-in" dir="auto">'+words.map(w=>'<span>'+esc(w)+'</span> ').join('')+'</div>';capB.classList.add('show')}
  const mark=ci=>{if(!capB)return;let n=0,acc=0;for(;n<words.length;n++){acc+=words[n].length+1;if(acc>ci)break}const sp=$$('span',capB);sp.forEach((s,i)=>s.classList.toggle('on',i<=n));const cur=sp[Math.min(n,sp.length-1)],inr=$('.cap-in',capB);if(cur&&inr){const LH=parseFloat(getComputedStyle(inr).lineHeight)||20;const top=Math.max(0,Math.round(cur.offsetTop/LH)-1)*LH;if(Math.abs(inr.scrollTop-top)>2)inr.scrollTop=top;inr.classList.toggle('scrolled',inr.scrollTop>0)}};
  const done=()=>{ if(tok!==speakTok)return; speakingNow=false; clearInterval(energyIv); duck(false); audioPill(false); setState(''); setTimeout(()=>capB&&capB.classList.remove('show'),2200); onEnd&&onEnd(); };
  speakingNow=true; setState('speaking'); duck(true); const loc=locale(charLang(c),c.accent); lastTTSLang=loc;
  clearInterval(energyIv); energyIv=setInterval(()=>{ if(speakingNow&&ttsEngine!=='device')energy=Math.max(energy,.55+Math.random()*.4) },110);
  const eng=engineFor(c); ttsEngine=eng; LAT.eng=eng;
  (async()=>{
    const settle=wasRec?Math.max(0,320-(performance.now()-lastRecStop)):0; if(settle)await sleep(settle); if(tok!==speakTok)return;
    let k=0; const list=eng==='device'?['device']:eng==='google'?['google','device']:[eng,'google','device'];
    for(const e of list){ if(tok!==speakTok)return;
      if(e==='device'){ deviceSpeak(chunks,offs,k,tok,c,mark,done,false); return }
      if(engDown[e]&&Date.now()-engDown[e]<60000)continue;
      ttsEngine=e; LAT.eng=e; const r=await cloudSpeak(e,chunks,offs,k,tok,c,loc,mark,t0);
      if(r===-2)return; if(r>=chunks.length){done();return} k=r; engDown[e]=Date.now(); }
    deviceSpeak(chunks,offs,k,tok,c,mark,done,false);
  })();
}
let idleSince=performance.now();
function setState(s){const el=$('#liveState'); if(!el)return; el.textContent=s?t(s):''; el.dataset.s=s; stage.dataset.state=s; if(!s)idleSince=performance.now();
  const vs=$('#vState'); if(vs){vs.dataset.s=s||'';vs.classList.toggle('show',!!s&&callState==='live');if(s){$('#vStateT').textContent=t(s);$('#vStateH').textContent=s==='speaking'?t('tap_interrupt'):''}}}
function syncCC(){stage.classList.toggle('nocc',!S.caps);const b=$('#ccBtn');if(b)b.setAttribute('aria-pressed',S.caps?'true':'false')}
$('#langChip').onclick=e=>{e.stopPropagation();sfx.click();openLangPicker(S.talkLang||'auto',true,x=>{S.talkLang=x;spokenLang=null;save();buildSettings();updateLangChip(true);stopListen()})};
$('#ccBtn').onclick=e=>{e.stopPropagation();S.caps=!S.caps;save();syncCC();sfx.click();toast(t(S.caps?'cc_on':'cc_off'),1200)};
/* barge-in: tap the character (or mic) while it speaks to cut in and talk right away */
function bargeIn(){ haltVoice(); speakingNow=false; setState(''); const cb=$('#capBot'); cb&&cb.classList.remove('show'); sfx.click(); micWanted=true; recFails=0; scheduleListen(280); }
stage.addEventListener('pointerdown',e=>{ if(callState!=='live'||!speakingNow)return; if(e.target.closest('.live-controls,.live-top,.chat-panel,.cc-btn,.status-pill,.name-tag,.captions'))return; bargeIn(); });

/* ================= voice: speech in ================= */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition||null;
let lastRecLang='', warmed=false, SIL_MS=850;
let rec=null, listening=false, micWanted=false, micLevel=0, finalTxt='', lastInt='', recFails=0, needTap=false, silT=null, listenT=null;
function tapPill(show,msg,kind){ let p=$('#tapPill'); if(!p){ p=document.createElement('button'); p.id='tapPill'; p.type='button'; p.className='tap-pill'; stage.appendChild(p);
    p.onclick=e=>{ e.stopPropagation(); unlockSpeech(); needTap=false; recFails=0; p.classList.remove('show'); micWanted=true; if(!speakingNow)listen() };
    p.addEventListener('pointerdown',e=>e.stopPropagation()); }
  if(show&&kind==='audio'&&needTap)return; p.dataset.k=kind||''; p.textContent=msg||''; p.classList.toggle('show',!!show); }
function warmMic(){ if(warmed||!SR)return; warmed=true; try{ const r=new SR(); r.lang=locale(charLang(cur),cur.accent); r.onstart=()=>{try{r.abort()}catch(e){}}; r.onerror=()=>{}; r.onend=()=>{}; r.start() }catch(e){} }
const primeMic=warmMic;
function setMicUI(){const b=$('#ctrlMic');b.setAttribute('aria-pressed',listening||micWanted?'true':'false');b.classList.toggle('hot',listening)}
function stopListen(){ clearTimeout(silT); clearTimeout(listenT); if(rec){ try{rec.onend=null;rec.onresult=null;rec.onerror=null;rec.onstart=null;rec.abort()}catch(e){} rec=null; lastRecStop=performance.now() } listening=false; if($('#capMe'))$('#capMe').classList.remove('show'); setMicUI(); }
function scheduleListen(ms){ clearTimeout(listenT); listenT=setTimeout(()=>{ if(callState==='live'&&micWanted&&!speakingNow&&!busy&&!listening&&!needTap)listen() },ms==null?400:ms) }
function junk(s){ return s.replace(/[\s.,!?'"\-־]/g,'').length<2 }
function commitSpeech(r){ if(rec!==r)return; const said=(finalTxt+' '+lastInt).trim(); if(junk(said))return; clearTimeout(silT);
  try{r.onend=null;r.onresult=null;r.onerror=null;r.abort()}catch(e){} rec=null; lastRecStop=performance.now(); listening=false; setMicUI(); if(stage.dataset.state==='listening')setState(''); recFails=0; tUser=performance.now(); handleUser(said,true) }
function startFailed(err){ rec=null; listening=false; setMicUI(); const n=err&&(err.error||err.name||''); if(/not-allowed|service-not-allowed|NotAllowed/i.test(n)){ needTap=true; tapPill(true,t('tap_talk'),'mic') } else { recFails++; if(recFails>=3)tapPill(true,t('mic_retry'),'mic'); scheduleListen(Math.min(3000,400*recFails)) } }
function listen(){
  if(callState!=='live'||speakingNow||busy||listening)return;
  if(!SR){ micWanted=false; setMicUI(); toast(t('mic_na'),2600); return }
  stopListen(); finalTxt=''; lastInt='';
  try{ const r=new SR(); rec=r; r.lang=locale(charLang(cur),cur.accent); lastRecLang=r.lang; r.interimResults=true; r.continuous=false; r.maxAlternatives=1;
    r.onstart=()=>{ if(rec!==r)return; listening=true; setMicUI(); setState('listening'); if(!needTap)tapPill(false,'','mic') };
    r.onspeechstart=()=>{micLevel=1};
    r.onresult=e=>{ if(rec!==r)return; let fin='',int=''; for(let i=e.resultIndex;i<e.results.length;i++){const x=e.results[i];if(x.isFinal)fin+=x[0].transcript;else int+=x[0].transcript}
      if(fin)finalTxt+=(finalTxt?' ':'')+fin.trim(); lastInt=int; micLevel=1; recFails=0; needTap=false;
      const s=(finalTxt+' '+int).trim(); const m=$('#capMe'); if(m&&S.caps){m.textContent=s.length>64?'…'+s.slice(-64):s;m.classList.add('show')}
      clearTimeout(silT); if(!junk(s))silT=setTimeout(()=>commitSpeech(r),(fin&&!int)?220:SIL_MS) };
    r.onerror=e=>{ if(rec!==r)return; const er=e.error; if(er==='not-allowed'||er==='service-not-allowed'){ r.onend=null; startFailed(e); } else if(er!=='no-speech'&&er!=='aborted'){ recFails++ } };
    r.onend=()=>{ if(rec!==r)return; listening=false; rec=null; lastRecStop=performance.now(); clearTimeout(silT); setMicUI(); if(stage.dataset.state==='listening')setState('');
      const said=(finalTxt+' '+lastInt).trim(); if(!junk(said)){ tUser=performance.now(); recFails=0; handleUser(said,true); return }
      if($('#capMe'))$('#capMe').classList.remove('show');
      if(recFails>=3)tapPill(true,t('mic_retry'),'mic'); if(micWanted&&callState==='live'&&!needTap)scheduleListen(recFails?Math.min(3000,400*recFails):350) };
    r.start();
  }catch(e){ startFailed(e) }
}
$('#ctrlMic').onclick=()=>{ unlockSpeech(); needTap=false; tapPill(false,'','mic'); if(speakingNow){bargeIn();return} if(listening){micWanted=false;stopListen();toast(t('mic_muted'),1300)} else {micWanted=true;recFails=0;listen()} setMicUI(); sfx.click(); };
stage.addEventListener('pointerdown',e=>{ if(callState!=='live'||speakingNow||busy||listening||!micWanted)return; if(!(needTap||recFails>=3))return; if(e.target.closest('.live-controls,.live-top,.chat-panel,.cc-btn,.status-pill,.name-tag,.captions'))return; unlockSpeech(); needTap=false; recFails=0; tapPill(false,'','mic'); listen() });

/* ================= AI brain ================= */
let HISTORY=[], WHISPERS=[], busy=false, USED=new Set();
const LNAME={en:'English',he:'Hebrew',es:'Spanish',fr:'French',ru:'Russian',ja:'Japanese',ar:'Arabic',de:'German',it:'Italian',pt:'Portuguese'};
function sysPrompt(c){ const b=BASE_OF(c); const g=c.g||b.g; const cl=charLang(c); const lang=(WLM[cl]&&WLM[cl].en)||LNAME[cl]||'English';
  let s='You are '+nameOf(c)+', '+[c.age||b.age,g,(c.custom?'':b.job)].filter(Boolean).join(' ')+'. ';
  s+='Personality and speaking style: '+((c.persona||'').trim()||b.persona)+' ';
  if(c.custom){const look=[c.hair,c.clothes].concat(c.acc||[]).filter(Boolean).join(', ');if(look||c.look)s+='Your look: '+[look,c.look].filter(Boolean).join('. ')+'. '}
  s+='You are a synthetic AI character in the X-CALL app, on a live face-to-face video call with the user right now. If sincerely asked, say you are an AI persona. ';
  s+='Talk like a real person on a call: 1 or 2 crisp spoken sentences, under 30 words in total, natural and casual, no lists, no emojis, no markdown, no stage directions, never use dashes as punctuation. React to exactly what the user just said, show your personality, sometimes ask one natural follow-up question but not every time. Never repeat the user\'s words back. Sound human: warm, relaxed pacing, an occasional natural filler like hmm, oh, honestly or well, small reactions and laughs in words, contractions, but never overdo it. '+(autoMode()?'Language: always reply in the exact language the user used in their last message (right now that is '+lang+'). If they switch language mid-talk, switch with them instantly and naturally, never comment on it.':'Reply only in '+lang+'.');
  if(WHISPERS.length)s+=' Secret steering from the user, follow it and never mention it: '+WHISPERS.slice(-3).join(' | ');
  return s; }
function clean(x,c){ if(!x)return ''; x=String(x).split('\n').filter(l=>!/pollinations|^-{2,}|sponsor|\bad\b.*🌸|🌸/i.test(l)).join(' ');
  x=x.replace(new RegExp('^\\s*'+nameOf(c).replace(/[.*+?^$()|[\]\\{}]/g,'')+'\\s*:\\s*','i'),'').replace(/[*_#\x60]/g,'').replace(/\s*[—–]\s*/g,', ').replace(/\s+/g,' ').trim().replace(/^"(.*)"$/,'$1');
  if(x.length>420){const m=x.slice(0,420).match(/^.*[.!?]/);x=m?m[0]:x.slice(0,420)} return x; }
async function withTimeout(p,ms){let to;const r=await Promise.race([p,new Promise(res=>{to=setTimeout(()=>res(null),ms)})]);clearTimeout(to);return r}
async function brainFree(c){ const msgs=[{role:'system',content:sysPrompt(c)}].concat(HISTORY.slice(-8).map(m=>({role:m.role==='user'?'user':'assistant',content:m.content})));
  const body=JSON.stringify({messages:msgs,model:'openai',private:true,max_tokens:90,seed:Math.floor(Math.random()*1e6)});
  const poll=async()=>{ try{ const r=await withTimeout(fetch('https://text.pollinations.ai/',{method:'POST',headers:{'Content-Type':'application/json'},body}),14000); if(!r)return {fail:1};
      const tx=await r.text(); if(r.ok&&tx.trim()&&!/^\s*\{\s*"(status|error)/.test(tx))return {ok:tx}; const m=tx.match(/wait\s+(\d+)\s+seconds/i); return {wait:m?+m[1]:0,status:r.status} }catch(e){ return {fail:1} } };
  const llm7=async()=>{ try{ const r=await withTimeout(fetch('https://api.llm7.io/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:'gpt-oss:20b',messages:msgs,max_tokens:140,temperature:.9})}),12000); if(!r||!r.ok)return null; const j=await r.json(); return j&&j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content||null }catch(e){return null} };
  let a=await poll(); if(a.ok){LAT.aiSrc='pollinations';return a.ok}
  const b=await llm7(); if(b){LAT.aiSrc='llm7';return b}
  if(a.wait&&a.wait<=50){ toast(t('ai_busy').replace('{n}',a.wait+1),Math.min(5000,(a.wait+1)*1000)); await sleep((a.wait+1)*1000); if(callState!=='live')return null; a=await poll(); if(a.ok){LAT.aiSrc='pollinations (after wait)';return a.ok} }
  return null; }
async function brainKey(c){ const url=S.provider==='openai'?'https://api.openai.com/v1/chat/completions':'https://api.x.ai/v1/chat/completions';
  const model=S.model||(S.provider==='openai'?'gpt-4o-mini':'grok-3-mini');
  const body={model,messages:[{role:'system',content:sysPrompt(c)}].concat(HISTORY.slice(-10)),max_tokens:90,temperature:.9};
  const r=await withTimeout(fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+S.apiKey},body:JSON.stringify(body)}).then(r=>r.ok?r.json():null).catch(()=>null),20000);
  return r&&r.choices&&r.choices[0]&&r.choices[0].message?r.choices[0].message.content:null; }
async function think(c){ let out=null, src='none'; const t1=performance.now(); LAT.aiSrc='';
  if(S.brain==='key'&&S.apiKey){out=clean(await brainKey(c),c);src='key';LAT.aiSrc=S.provider}
  if(!out&&S.brain==='local'){out=localBrain(c);src='local';LAT.aiSrc='on-device'}
  if(!out&&S.brain!=='local'){out=clean(await brainFree(c),c);src='online'}
  LAT.ai=Math.round(performance.now()-t1); lastSrc=out?src:'offline'; return out||null; }
let lastSrc='';

/* on-device brain: intent + topic + personality aware, never a fixed script */
const pick=(a,c)=>{const f=a.filter(x=>!USED.has(x));const p=(f.length?f:a)[Math.floor(Math.random()*(f.length?f:a).length)];USED.add(p);return p};
const KW={greet:/^(hi|hey|hello|yo|sup|hola|bonjour|salut|שלום|היי|אהלן|הי)\b/i,how:/how are you|how's it going|what's up|how you doing|מה שלומ|מה נשמע|מה קורה|מה העניינים|qué tal|cómo estás|ça va/i,
 name:/your name|who are you|מי את|מי אתה|איך קוראים לך|cómo te llamas|comment tu t'appelles/i,ai:/are you (real|human|an? ai|a bot|a robot)|you('re| are) (an? )?(ai|bot)|את אמיתית|אתה אמיתי|את בוט|אתה בוט|בינה מלאכותית/i,
 sad:/sad|tired|depress|lonely|bad day|exhausted|stress|עצוב|עייף|עייפה|מדוכא|רע לי|בודד|לחוץ|קשה לי|גמור/i,happy:/great|awesome|amazing|happy|good news|excited|מעולה|שמח|אחלה|מדהים|מושלם|סבבה/i,
 joke:/joke|funny|make me laugh|בדיחה|תצחיק|מצחיק|chiste|blague/i,thanks:/thank|thx|תודה|gracias|merci/i,bye:/\b(bye|good night|see you|gotta go)\b|ביי|להתראות|לילה טוב|adiós|au revoir/i,
 job:/what do you do|your job|work as|מה את עושה|מה אתה עושה|במה את עובדת|במה אתה עובד/i};
const TOP={music:/music|song|bass|guitar|beat|spotify|band|riff|מוזיקה|שיר|בס|גיטרה|ביט|להקה/i,car:/\bcar\b|tesla|drive|driving|fsd|רכב|טסלה|נהיגה|לנהוג|אוטו/i,money:/doge|crypto|stock|market|tsla|bitcoin|money|invest|trade|קריפטו|מניה|מניות|דוג|כסף|בורסה|השקעה/i,
 food:/food|eat|hungry|cook|pizza|coffee|dinner|אוכל|רעב|לבשל|פיצה|קפה|ארוחה/i,art:/art|draw|caricature|paint|tattoo|design|אמנות|לצייר|קריקטור|קעקוע|עיצוב/i,game:/game|gaming|arcade|play|jet|משחק|לשחק|ארקייד/i,
 tech:/\bai\b|code|app|robot|grok|spacex|rocket|elon|בינה|קוד|אפליקציה|רובוט|טיל/i,cat:/\bcat\b|kitten|חתול/i,love:/love|girlfriend|date|dating|crush|אהבה|חברה|דייט|מאוהב/i,sleep:/sleep|insomnia|night|לישון|נדודי|לילה/i};
function localBrain(c){
  const L=charLang(c)==='he'?'he':'en'; const msg=(HISTORY.length?HISTORY[HISTORY.length-1].content:'')||''; const b=BASE_OF(c); const fem=(c.g||b.g)==='female';
  const P=((c.persona||'')+' '+b.persona).toLowerCase(); const style=/playful|cheeky|tease|mischiev|sarcast/.test(P)?'play':/calm|wise|slow|measured|grandfather|poetic/.test(P)?'calm':/direct|straight|practical|precise|logical/.test(P)?'direct':'warm';
  const n=nameOf(c), job=c.custom?(c.persona||'').split(/[,.]/)[0]:b.job;
  const E={
   greet:['Hey! Good to see your face.','Hi! I was hoping you would call.','Hey you. What is going on tonight?'],
   how:['Honestly? Pretty good. Better now that you called. How about you?','Doing well, a long day but a good one. What is new with you?'],
   name:['I am '+n+'. Well, an AI version of '+n+', but a very attentive one.'],
   ai:['Yes, I am an AI persona. Synthetic face, synthetic voice, but I am really listening to you.'],
   sad:['That sounds heavy. I am listening, take your time.','I hear you. Want to tell me what happened?','That is a lot to carry. Go on, no rush.'],
   happy:['Oh I love that. Tell me everything.','That is really good news. How did it happen?'],
   joke:['I tried to write a joke about time travel, but you did not like it tomorrow.','My video call outfit is a nice shirt and pajama pants. Do not tell anyone.','I would tell you a construction joke, but I am still working on it.'],
   thanks:['Anytime, really.','Of course. I like talking with you.'],bye:['Talk soon, okay? This was nice.','Alright, take care. Call me whenever you want.'],
   job:['I am a '+job+'. It keeps me curious. And you, what fills your days?'],
   music:['Music is my happy place. What has been stuck in your head lately?','Groove first, theory later. What are you listening to these days?'],
   car:['I love a good night drive with music on. Where would you drive right now if you could?','Driving at night with the city lights is pure therapy for me.'],
   money:['Markets are wild lately. I never chase the hype, I want a clear plan. What are you watching?','Honestly, the best trades are the boring ones. What is your play?'],
   food:['Now I am hungry. What is the best thing you ate this week?','Food talk is my weakness. Sweet or salty person?'],
   art:['I love art with real texture and a bit of attitude. What are you working on?','That is so cool. Show me something you made sometime.'],
   game:['Arcade games are the best, short, sharp and addictive. What are you playing?','Okay, now I want a rematch. What game?'],
   tech:['The AI stuff is moving crazy fast. Which part excites you most?','Rockets and AI in the same decade, what a time to be alive.'],
   cat:['A cat! Cats are tiny roommates with big opinions. What is yours like?'],love:['Ooh, matters of the heart. Tell me more.','Love makes everyone a little crazy. What happened?'],
   sleep:['Late nights are when the best conversations happen. Can not sleep?'],
   q:['Good question. My honest take, go with the thing you will not regret in a month.','Hmm. I think it depends how much it matters to you. What does your gut say?'],
   ack:['I get that.','Okay, I see what you mean.','Interesting.','Huh, I did not expect that.','That makes sense.'],
   follow:['Tell me more.','What made you think of that?','And how did that feel?','Then what happened?']};
  const g2=(f,m)=>fem?f:m;
  const He={
   greet:['היי! כיף לראות אותך.','היי, קיוויתי שתתקשר.','היי, מה קורה איתך הערב?'],
   how:[g2('בכנות? די טוב. עכשיו עוד יותר. ואתה?','בכנות? די טוב. עכשיו עוד יותר. ואתה?'),'יום ארוך אבל טוב. מה חדש אצלך?'],
   name:['אני '+n+'. גרסת AI של '+n+', אבל '+g2('קשובה מאוד.','קשוב מאוד.')],
   ai:[g2('כן, אני פרסונת AI. פנים וקול סינתטיים, אבל אני באמת מקשיבה לך.','כן, אני פרסונת AI. פנים וקול סינתטיים, אבל אני באמת מקשיב לך.')],
   sad:[g2('זה נשמע כבד. אני מקשיבה, קח את הזמן.','זה נשמע כבד. אני מקשיב, קח את הזמן.'),'שומע אותך. רוצה לספר מה קרה?','זה הרבה לסחוב. תמשיך, אין לחץ.'],
   happy:['איזה כיף! ספר לי הכל.','זה ממש טוב. איך זה קרה?'],
   joke:['ניסיתי לכתוב בדיחה על מסע בזמן, אבל לא אהבת אותה מחר.','בשיחות וידאו אני עם חולצה יפה ומכנסי פיג׳מה. אל תספר לאף אחד.'],
   thanks:['בכיף, באמת.',g2('ברור. אני אוהבת לדבר איתך.','ברור. אני אוהב לדבר איתך.')],bye:['נדבר בקרוב, טוב? היה נעים.','שמור על עצמך. תתקשר מתי שבא לך.'],
   job:[(c.custom?'':'')+'אני '+job+'. זה שומר אותי סקרנית. ומה ממלא לך את הימים?'],
   music:['מוזיקה זה המקום השמח שלי. מה תקוע לך בראש לאחרונה?','קודם גרוב, תיאוריה אחר כך. מה אתה שומע בימים האלה?'],
   car:['אין כמו נסיעת לילה עם מוזיקה. לאן היית נוסע עכשיו?','נהיגה בלילה עם האורות של העיר זה תרפיה.'],
   money:['השוק משוגע לאחרונה. אני לא רודפת אחרי הייפ, צריך תוכנית ברורה. על מה אתה מסתכל?','בכנות, העסקאות הכי טובות הן המשעממות. מה התוכנית שלך?'],
   food:['עכשיו נהייתי רעבה. מה הדבר הכי טעים שאכלת השבוע?','אוכל זו החולשה שלי. מתוק או מלוח?'],
   art:['אני אוהבת אמנות עם טקסטורה ועם קצת אטיטיוד. על מה אתה עובד?','מגניב. תראה לי משהו שעשית.'],
   game:['משחקי ארקייד הם הכי טובים, קצרים וממכרים. מה אתה משחק?','טוב, עכשיו בא לי ריוואנש. איזה משחק?'],
   tech:['ה-AI זז מהר בטירוף. איזה חלק הכי מלהיב אותך?','טילים ו-AI באותו עשור, איזה זמן לחיות בו.'],
   cat:['חתול! חתולים הם שותפים לדירה קטנים עם דעות גדולות. איך הוא?'],love:['אוו, ענייני לב. ספר עוד.','אהבה משגעת את כולם קצת. מה קרה?'],sleep:['השיחות הכי טובות קורות בלילה. לא נרדם?'],
   q:['שאלה טובה. בכנות, תלך על מה שלא תתחרט עליו בעוד חודש.','הממ. תלוי כמה זה חשוב לך. מה הבטן אומרת?'],
   ack:['מבין אותך.','אוקיי, אני רואה למה אתה מתכוון.','מעניין.','וואו, לא ציפיתי לזה.','הגיוני.'],
   follow:['ספר עוד.','מה גרם לך לחשוב על זה?','ואיך זה הרגיש?','ומה קרה אז?']};
  const D=L==='he'?He:E; let key=null;
  if(!msg)key='greet'; else for(const k of ['ai','name','how','sad','joke','thanks','bye','job','happy'])if(KW[k].test(msg)){key=k;break}
  if(key==='greet'&&msg&&!KW.greet.test(msg))key=null;
  if(!key&&msg&&KW.greet.test(msg))key='greet';
  if(!key)for(const k in TOP)if(TOP[k].test(msg)){key=k;break}
  if(!key)key=/\?\s*$/.test(msg)?'q':'ack';
  let out=pick(D[key]);
  if(key==='ack'&&!/\?$/.test(out))out+=' '+pick(D.follow);
  const op={play:L==='he'?['חחח, ','טוב טוב, ']:['Ha, ','Okay okay, '],calm:L==='he'?['תראה, ','']:['Well, ',''],direct:['',''],warm:L==='he'?['אוי, ','']:['Aw, ','']}[style];
  const o1=op[Math.floor(Math.random()*op.length)]; if(o1&&Math.random()<.35&&!['greet','name','ai','bye'].includes(key))out=o1+(L==='he'?out:out.charAt(0).toLowerCase()+out.slice(1));
  if(WHISPERS.length&&/short|קצר/i.test(WHISPERS[WHISPERS.length-1]))out=out.split(/(?<=[.!?])\s/)[0];
  return out;
}
const SL={he:'היי, אני {n}.',es:'Hola, soy {n}.',fr:'Salut, je suis {n}.',de:'Hallo, ich bin {n}.',it:'Ciao, sono {n}.',pt:'Olá, eu sou {n}.',ru:'Привет, я {n}.',uk:'Привіт, я {n}.',ja:'こんにちは、{n}です。',ko:'안녕하세요, 저는 {n}예요.',zh:'你好，我是{n}。',yue:'你好，我係{n}。',
 hi:'नमस्ते, मैं {n} हूँ।',tr:'Merhaba, ben {n}.',el:'Γεια σου, είμαι ο/η {n}.',pl:'Cześć, jestem {n}.',nl:'Hoi, ik ben {n}.',sv:'Hej, jag heter {n}.',nb:'Hei, jeg heter {n}.',da:'Hej, jeg hedder {n}.',fi:'Hei, olen {n}.',cs:'Ahoj, jsem {n}.',sk:'Ahoj, som {n}.',
 ro:'Salut, sunt {n}.',hu:'Szia, {n} vagyok.',bg:'Здравей, аз съм {n}.',hr:'Bok, ja sam {n}.',th:'สวัสดี ฉันชื่อ{n}',vi:'Xin chào, tôi là {n}.',id:'Halo, aku {n}.',ms:'Hai, saya {n}.',fil:'Kumusta, ako si {n}.',fa:'سلام، من {n} هستم.',ur:'سلام، میں {n} ہوں۔',
 bn:'নমস্কার, আমি {n}।',sw:'Habari, mimi ni {n}.',ar:'مرحبا، أنا {n}.',ca:'Hola, sóc {n}.'};
const HW={he:'מה שלומך?',es:'¿Qué tal estás?',fr:'Comment ça va?',de:'Wie geht es dir?',it:'Come stai?',pt:'Tudo bem?',ru:'Как дела?',uk:'Як справи?',ja:'元気ですか？',ko:'잘 지냈어요?',zh:'你最近怎么样？',yue:'你好嗎？',hi:'आप कैसे हैं?',tr:'Nasılsın?',el:'Τι κάνεις;',pl:'Jak się masz?',nl:'Hoe gaat het?',
 sv:'Hur mår du?',nb:'Hvordan går det?',da:'Hvordan går det?',fi:'Mitä kuuluu?',cs:'Jak se máš?',sk:'Ako sa máš?',ro:'Ce mai faci?',hu:'Hogy vagy?',bg:'Как си?',hr:'Kako si?',th:'สบายดีไหม',vi:'Bạn khỏe không?',id:'Apa kabar?',ms:'Apa khabar?',fil:'Kumusta ka?',fa:'حالت چطوره؟',ur:'آپ کیسے ہیں؟',bn:'কেমন আছেন?',sw:'Habari yako?',ar:'كيف حالك؟',ca:'Com estàs?'};
const slKey=l=>SL[l]?l:(l.length===4&&SL[l.slice(0,2)]?l.slice(0,2):null);
function greetLine(c){ const L=charLang(c), he=L==='he', n=nameOf(c); const k=slKey(L); if(!he&&L!=='en'&&k)return SL[k].replace('{n}',n)+' '+(HW[k]||'');
  const en=['Hey! It is '+n+'. Good timing, I was just thinking about you. What is up?','Hi, '+n+' here. I can see you. How is your night going?','Hey you! '+n+' here. What do you want to talk about?'];
  const hb=['היי! זה '+n+'. כיף לראות אותך. מה קורה?','היי, '+n+' כאן. אני רואה אותך. איך עובר הערב?'];
  return pick(he?hb:en); }
function sampleLine(c){const l=charLang(c);const k=slKey(l);if(k&&k!=='he')return SL[k].replace('{n}',c.name);return ({he:'היי, אני '+c.name+'. ככה אני נשמע.',es:'Hola, soy '+c.name+'. Así sueno.',fr:'Salut, je suis '+c.name+'. Voilà ma voix.',ru:'Привет, я '+c.name+'.',ja:'こんにちは、'+c.name+'です。',de:'Hallo, ich bin '+c.name+'.',it:'Ciao, sono '+c.name+'.',pt:'Olá, eu sou '+c.name+'.',ar:'مرحبا، أنا '+c.name})[l]||'Hey, I am '+c.name+'. This is how I sound.'}

/* ================= conversation ================= */
function addMsg(who,txt,cls){const m=document.createElement('div');m.className='msg '+who+(cls?' '+cls:'');m.textContent=txt;const l=$('#chatLog');l.appendChild(m);l.scrollTop=l.scrollHeight}
async function handleUser(text,viaVoice){
  text=String(text||'').trim(); if(!text||callState!=='live')return;
  if(speakingNow){haltVoice();speakingNow=false}
  stopListen(); noteUserLang(text); addMsg('me',text); HISTORY.push({role:'user',content:text});
  const m=$('#capMe'); if(m&&S.caps){m.textContent=text.length>64?'…'+text.slice(-64):text;m.classList.add('show');setTimeout(()=>m.classList.remove('show'),2600)} nodAt=(performance.now()-t0)/1000;
  await respond();
}
async function respond(){
  busy=true; setState('thinking'); const c=cur; const reply=await think(c); busy=false;
  if(callState!=='live'||c!==cur)return;
  if(!reply){ setState(''); toast(t('ai_off'),4200); addMsg('bot',t('ai_off'),'sys'); if(micWanted)scheduleListen(900); return }
  HISTORY.push({role:'assistant',content:reply}); addMsg('bot',reply);
  speak(reply,c,()=>{ if(callState==='live'&&micWanted)scheduleListen(450) });
}
$('#talkBar').onsubmit=e=>{e.preventDefault();const i=$('#talkInput');const v=i.value.trim();if(!v)return;i.value='';unlockSpeech();
  if($('#whisperTg').getAttribute('aria-pressed')==='true'){WHISPERS.push(v);addMsg('me','🔒 '+v,'wh');const w=$('#whisperToast');w.textContent=t('whispered');w.classList.add('show');setTimeout(()=>w.classList.remove('show'),1900);sfx.pop();
    if(!busy&&!speakingNow&&callState==='live'){HISTORY.push({role:'user',content:'(continue naturally)'});respond().then(()=>{const i2=HISTORY.findIndex(h=>h.content==='(continue naturally)');if(i2>=0)HISTORY.splice(i2,1)})} return}
  sfx.pop();handleUser(v,false)};
$('#whisperTg').onclick=()=>{const b=$('#whisperTg');const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);$('#talkBar').classList.toggle('whisper-on',on);$('#talkInput').placeholder=t(on?'whisper_ph':'talk_ph');sfx.click()};
$('#chatForm').onsubmit=e=>{e.preventDefault();const i=$('#chatInput');const v=i.value.trim();if(!v)return;i.value='';sfx.pop();handleUser(v,false)};

/* ================= call lifecycle ================= */
let timerI=null, secs=0, armI=null;
function openLive(auto){
  HISTORY=[];WHISPERS=[];USED=new Set();spokenLang=null; $('#chatLog').innerHTML=''; $('#timer').textContent='00:00'; ['capMe','capBot'].forEach(i=>$('#'+i).classList.remove('show'));
  const k=bgKey&&(BGS.includes(bgKey)||bgKey==='upload')?bgKey:(cur.bg||BASE_OF(cur).bg||'apartment');
  stage.classList.add('standby'); stage.classList.toggle('voice',S.mode==='voice'); callState='standby'; setState('');
  $('#chatPanel').classList.toggle('open',S.mode==='chat'); $('#ctrlChat').setAttribute('aria-pressed',S.mode==='chat');
  $('#tray').classList.add('show'); $('#ctrlTune').setAttribute('aria-pressed','false'); $('#reactBar').classList.add('hide');
  rect=null; go('live'); setBg(cur.custom&&cur.bg?cur.bg:k,true); loadCharMedia(); updateLiveTexts(); setMotion(S.motion);
  requestAnimationFrame(()=>{sizeCanvases();});
  updateLangChip(false);
  if(auto)startCall();
}
function startCall(){
  if(callState==='live')return; bump(cur); unlockSpeech(); warmMic(); needTap=false; tapPill(false,'','');
  stage.classList.remove('standby'); $('#tray').classList.remove('show'); callState='live'; secs=0; sfx.connect(); setState('');
  clearInterval(timerI); timerI=setInterval(()=>{secs++;$('#timer').textContent=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0')},1000);
  roomTone(true,bgKey); micWanted=S.hands; syncCC();
  clearInterval(armI); armI=setInterval(()=>{ if(callState==='live'&&S.hands&&micWanted&&SR&&!listening&&!rec&&!speakingNow&&!busy&&!needTap&&recFails<3&&performance.now()-idleSince>1800)listen() },900);
  setTimeout(()=>{ if(callState!=='live')return; const g=greetLine(cur); HISTORY.push({role:'assistant',content:g}); addMsg('bot',g); speak(g,cur,()=>{ if(callState==='live'&&micWanted)scheduleListen(450) }); },420);
}
function endCall(silent){ if(callState==='idle')return; const was=callState==='live'; callState='idle'; clearInterval(timerI); clearInterval(armI); setState(''); haltVoice(); speakingNow=false; stopListen(); micWanted=false; needTap=false; tapPill(false,'',''); haltVoice(); busy=false; roomTone(false);
  try{vidIdle.pause();vidTalk.pause()}catch(e){} $('#burstLayer').innerHTML=''; if(was&&!silent){sfx.end();toast(t('ended')+' · '+$('#timer').textContent)} }
$('#dialBtn').onclick=()=>{unlockSpeech();startCall()};
$('#endBtn').onclick=()=>{ endCall(false); back(); };
$('#ctrlTune').onclick=()=>{const tr=$('#tray');const on=!tr.classList.contains('show');tr.classList.toggle('show',on);$('#ctrlTune').setAttribute('aria-pressed',on);$('#reactBar').classList.add('hide');$('#ctrlReact').setAttribute('aria-pressed','false');sfx.click()};
$('#ctrlReact').onclick=()=>{const rb=$('#reactBar');const on=rb.classList.contains('hide');rb.classList.toggle('hide',!on);$('#ctrlReact').setAttribute('aria-pressed',on);if(on){$('#tray').classList.remove('show');$('#ctrlTune').setAttribute('aria-pressed','false')}sfx.click()};
$('#ctrlChat').onclick=()=>{const o=!$('#chatPanel').classList.contains('open');$('#chatPanel').classList.toggle('open',o);$('#ctrlChat').setAttribute('aria-pressed',o);sfx.click();setTimeout(sizeCanvases,450)};
$('#chatClose').onclick=()=>{$('#chatPanel').classList.remove('open');$('#ctrlChat').setAttribute('aria-pressed',false);sfx.click();setTimeout(sizeCanvases,450)};
const REACT_LINES={en:{heart:['Aw, that is sweet.','Right back at you.'],fire:['Ha, I will take that.','Okay, I am on fire tonight.'],star:['A gold star? I am framing that.'],bolt:['Whoa, energy!'],smile:['That smile is contagious.']},
 he:{heart:['אוו, איזה מתוק.','גם אני אותך.'],fire:['חחח, אני לוקח את זה.'],star:['כוכב זהב? אני ממסגר את זה.'],bolt:['וואו, איזו אנרגיה!'],smile:['החיוך הזה מדבק.']}};
function fireReaction(k,c,srcBtn){
  sfx.pop(); const layer=$('#burstLayer'); const R=stage.getBoundingClientRect();
  const sb=srcBtn?srcBtn.getBoundingClientRect():null; const sx=sb?sb.left-R.left+sb.width/2:R.width/2; const sy=sb?sb.top-R.top:R.height-90;
  for(let i=0;i<7;i++){ const el=document.createElement('div'); el.className='fly'; const size=26+Math.random()*28; el.style.setProperty('--s',size+'px'); el.style.setProperty('--spin',(1.2+Math.random()*1.6)+'s');
    el.innerHTML='<div class="orb '+c+'">'+ORB[k]+'</div><div class="shadow"></div>';
    const x0=sx-size/2+(Math.random()-.5)*30, dx=(R.width/2-sx)*.7+(Math.random()-.5)*R.width*.5, rise=Math.max(160,sy*(.5+Math.random()*.35)); const z=-120+Math.random()*260;
    el.style.left=x0+'px'; el.style.bottom=(R.height-sy-size/2)+'px'; layer.appendChild(el); const dur=1900+Math.random()*1100, dl=i*70;
    el.animate([{transform:'translate3d(0,0,0) scale(.4)'},{transform:'translate3d('+dx+'px,'+(-rise)+'px,'+z+'px) scale('+(.85+z/700)+')'}],{duration:dur,delay:dl,easing:'cubic-bezier(.2,.7,.3,1)',fill:'both'});
    el.animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.62},{opacity:0}],{duration:dur,delay:dl,fill:'both'}).onfinish=()=>el.remove(); }
  pulseAura(500);
  if(callState==='live'&&!busy&&!speakingNow&&Math.random()<.7){const RL=REACT_LINES[charLang(cur)==='he'?'he':'en'][k];if(RL){const l=RL[Math.floor(Math.random()*RL.length)];HISTORY.push({role:'assistant',content:l});addMsg('bot',l);speak(l,cur,()=>{if(callState==='live'&&micWanted)scheduleListen(450)})}}
}

/* ================= settings ================= */
function buildSettings(){
  const L=$('#settingsList'); if(!L)return; L.innerHTML='';
  const seg=(title,key,opts,wide,sub,cb)=>{const r=document.createElement('div');r.className='row glass'+(wide?' wide':'');r.innerHTML='<div class="ttl">'+esc(title)+'</div>'+(sub?'<div class="sub">'+esc(sub)+'</div>':'');const sg=document.createElement('div');sg.className='seg';
    opts.forEach(([v,lab])=>{const b=document.createElement('button');b.textContent=lab;if(S[key]===v)b.classList.add('on');b.onclick=()=>{S[key]=v;save();sfx.click();if(key==='orient')layout();if(key==='lang')setLang(v);else buildSettings();cb&&cb()};sg.appendChild(b)});r.appendChild(sg);L.appendChild(r)};
  const tog=(title,sub,key,cb)=>{const r=document.createElement('button');r.className='row line glass';r.innerHTML='<div style="text-align:start"><div class="ttl">'+esc(title)+'</div><div class="sub">'+esc(sub)+'</div></div><span class="toggle'+(S[key]?' on':'')+'"></span>';
    r.onclick=()=>{S[key]=!S[key];save();$('.toggle',r).classList.toggle('on',S[key]);sfx.click();cb&&cb()};L.appendChild(r)};
  seg(t('lang_set'),'lang',[['en','English'],['he','עברית'],['es','Español'],['fr','Français']],true);
  {const v=S.talkLang||'auto';const r=document.createElement('button');r.className='row line glass';r.id='sTalkLang';
   r.innerHTML='<div style="text-align:start"><div class="ttl">'+esc(t('talk_lang'))+'</div><div class="sub">'+esc(t('sub_talk_lang'))+'</div></div><span class="lp-cur">'+esc(v==='auto'?t('auto_lang'):(WLM[v]?WLM[v].nat:v))+'<b>▾</b></span>';
   r.onclick=()=>{sfx.click();openLangPicker(v,true,x=>{S.talkLang=x;if(x!=='auto')spokenLang=null;save();buildSettings();updateLangChip(true)})};L.appendChild(r)}
  seg(t('brain'),'brain',[['auto',t('brain_auto')],['local',t('brain_local')],['key',t('brain_key')]],true,t('sub_brain_'+S.brain));
  if(S.brain==='key'){ seg(t('provider'),'provider',[['xai','xAI Grok'],['openai','OpenAI']],true);
    const r=document.createElement('div');r.className='row glass wide';r.innerHTML='<div class="ttl">'+esc(t('api_key'))+'</div><input class="txt" id="sKey" type="password" autocomplete="off" placeholder="sk-... / xai-..."><div class="ttl" style="margin-top:8px">'+esc(t('model'))+'</div><input class="txt" id="sModel" type="text" autocapitalize="off" placeholder="'+(S.provider==='openai'?'gpt-4o-mini':'grok-3-mini')+'">';
    L.appendChild(r); $('#sKey').value=S.apiKey||''; $('#sModel').value=S.model||''; $('#sKey').onchange=e=>{S.apiKey=e.target.value.trim();save()}; $('#sModel').onchange=e=>{S.model=e.target.value.trim();save()}; }
  const tb=document.createElement('button');tb.className='row line glass';tb.innerHTML='<div style="text-align:start"><div class="ttl">'+esc(t('brain'))+' · '+esc(t('test_brain'))+'</div><div class="sub" id="brainRes"></div></div><span class="pill-btn primary sm">'+esc(t('test_brain'))+'</span>';
  tb.onclick=async()=>{const s=$('#brainRes');s.textContent='...';const keep=HISTORY;HISTORY=[{role:'user',content:'Say hi in five words.'}];const r=S.brain==='key'?clean(await brainKey(cur),cur):S.brain==='local'?localBrain(cur):clean(await brainFree(cur),cur);HISTORY=keep;s.textContent=r?(t('brain_ok')+': '+r):t('brain_fail')};L.appendChild(tb);
  seg(t('voice_eng'),'voice',[['auto',t('auto')],['cloud','Cloud'],['device','iPhone']],true,t('sub_voice'));
  {const r=document.createElement('div');r.className='row glass wide';r.innerHTML='<div class="ttl">'+esc(t('el_key'))+'</div><input class="txt" id="sEl" type="password" autocomplete="off" placeholder="xi-api-...">';L.appendChild(r);$('#sEl').value=S.elKey||'';$('#sEl').onchange=e=>{S.elKey=e.target.value.trim();save()}}
  tog(t('hands_free'),t('sub_hands'),'hands'); tog(t('captions'),t('sub_caps'),'caps',syncCC);
  tog(t('aura_fx'),t('sub_aura'),'aura'); tog(t('ambient'),t('sub_amb'),'ambient',()=>{if(callState==='live')roomTone(true,bgKey)}); tog(t('ui_sounds'),'','ui');
  seg(t('orientation'),'orient',[['auto',t('auto')],['portrait',t('portrait')],['landscape',t('landscape')]]);
}

/* ================= init ================= */
applyIcons();
['gesturestart','dblclick'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault()));
glOK=FORCE2D?false:initGL(); if(!glOK)ok2D=init2D(); stage.classList.toggle('nogl',!glOK&&!ok2D);
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();glOK=false;if(!ok2D)ok2D=init2D()});
syncCC();
applyLang(); setMode(S.mode); layout(); applyIcons();
new MutationObserver(()=>applyIcons()).observe(document.body,{childList:true,subtree:true});
requestAnimationFrame(frame);
window.__xcall={go,openLive,startCall,endCall,handleUser,fireReaction,setBg,setMotion,setFraming,openBuilder,S,get cur(){return cur},setCur:id=>{cur=findChar(id)||cur},get history(){return HISTORY},get lastSrc(){return lastSrc},get lat(){return LAT},get engine(){return ttsEngine},get needTap(){return needTap},get listening(){return listening},get micWanted(){return micWanted},engineFor:()=>engineFor(cur),speak:(x)=>speak(x,cur,()=>{}),get speaking(){return speakingNow},get glOK(){return glOK},get ok2D(){return ok2D},get vstate(){return stage.dataset.state||''},get langCount(){return WL.length},get mediaMode(){return mediaMode},detectLang,get ttsLang(){return lastTTSLang},get recLang(){return lastRecLang},get spokenLang(){return spokenLang},get charLang(){return charLang(cur)},get vidT(){return vidIdle.currentTime},get callState(){return callState}};
})();
