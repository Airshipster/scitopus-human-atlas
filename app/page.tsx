import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ArrowLeft, ChevronRight, Focus, Info, Layers3, List, Menu, Moon, Pause, Play, PlayCircle, RotateCcw, RotateCw, Search, Sun, UserRound, X } from 'lucide-react';
import CursorHandIcon from './cursor-hand-icon';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Combobox, ComboboxInput, ComboboxContent, ComboboxList, ComboboxItem, ComboboxEmpty } from '@/components/ui/combobox';
import AnatomyScene from './scene';
import { DEFAULT_VISIBLE, SYSTEMS, type Atlas, type Concept, type SceneState, type SystemId, type View } from './anatomy';
import { hideSelectedParts, partVisibility, showAllSystems } from './part-visibility';
import { publicAsset } from './public-asset';
type AtlasVideo = {
    videoId: string;
    title: string;
    channelName: string;
    channelAvatarUrl: string;
    thumbnailUrl: string;
    publishedAt: string;
    duration: string;
    url: string;
    categoryName: string;
    isShort?: boolean;
};
type VideoEvidence = {
    matchedBy: 'title';
    matchedTerms: string[];
};
type OrganVideoList = {
    label: string;
    matchCount: number;
    videoIds: string[];
    evidence?: Record<string, VideoEvidence>;
};
type VideoSnapshot = {
    snapshotAt: string;
    organs: Record<string, OrganVideoList>;
    videos: AtlasVideo[];
};
const BASE_STATE: SceneState = { explode: 0, visible: DEFAULT_VISIBLE, selected: [], hiddenParts: [], isolate: false, view: 'three-quarter', rotate: false, reset: 0 };
const SYSTEM_LABELS: Partial<Record<SystemId, string>> = {
    skeletal: 'Скелет', muscular: 'Мышцы', cardiac: 'Сердце', sensory: 'Органы чувств', arterial: 'Артерии', venous: 'Вены',
    nervous: 'Нервная система', respiratory: 'Дыхательная система', digestive: 'Пищеварительная система', urinary: 'Мочевыделительная система',
    lymphatic: 'Лимфатическая система', endocrine: 'Эндокринная система', reproductive: 'Репродуктивная система', integumentary: 'Покровы тела',
    connective: 'Соединительная ткань',
};
const SYSTEM_EXPLANATIONS_RU: Record<SystemId, string> = {
    skeletal: 'Кости поддерживают тело, защищают внутренние органы и служат местом прикрепления мышц.',
    muscular: 'Скелетные мышцы двигают тело, помогают сохранять осанку и вырабатывают тепло.',
    cardiac: 'Сердце направляет кровь к лёгким и по всему организму; клапаны поддерживают её движение в одном направлении.',
    sensory: 'Органы чувств воспринимают зрительные, слуховые и другие сигналы и передают их нервной системе.',
    arterial: 'Артерии несут кровь от сердца к органам и тканям; в лёгочном круге они направляют кровь к лёгким.',
    venous: 'Вены возвращают кровь к сердцу. Лёгочные вены несут насыщенную кислородом кровь от лёгких.',
    nervous: 'Головной мозг, спинной мозг и нервы передают и обрабатывают сигналы, координируя движения и работу организма.',
    respiratory: 'Дыхательные пути проводят воздух к лёгким, где кислород и углекислый газ обмениваются между воздухом и кровью.',
    digestive: 'Пищеварительная система расщепляет пищу, всасывает питательные вещества и воду и продвигает остатки дальше.',
    urinary: 'Почки фильтруют кровь и регулируют водно-солевой баланс. Моча проходит по мочеточникам в мочевой пузырь.',
    lymphatic: 'Лимфатические сосуды возвращают тканевую жидкость в кровоток, а лимфоузлы участвуют в иммунной защите.',
    endocrine: 'Эндокринные органы выделяют гормоны, которые регулируют обмен веществ, рост и другие процессы.',
    reproductive: 'В модели показаны структуры репродуктивной системы, входящие в выбранный анатомический справочник.',
    integumentary: 'Кожа и другие покровы защищают тело и участвуют в осязании и регуляции температуры.',
    connective: 'Хрящи, связки и другие соединительные ткани поддерживают и связывают части тела.',
};
const NAME_TRANSLATIONS: Record<string, string> = {
    'heart': 'Сердце', 'brain': 'Головной мозг', 'liver': 'Печень', 'stomach': 'Желудок', 'spleen': 'Селезёнка',
    'pancreas': 'Поджелудочная железа', 'urinary bladder': 'Мочевой пузырь', 'kidney': 'Почка', 'left kidney': 'Левая почка',
    'right kidney': 'Правая почка', 'left lung': 'Левое лёгкое', 'right lung': 'Правое лёгкое', 'lung': 'Лёгкое', 'trachea': 'Трахея',
    'bronchus': 'Бронх', 'esophagus': 'Пищевод', 'small intestine': 'Тонкая кишка', 'large intestine': 'Толстая кишка',
    'duodenum': 'Двенадцатиперстная кишка', 'appendix': 'Аппендикс', 'gallbladder': 'Жёлчный пузырь', 'thyroid gland': 'Щитовидная железа',
    'pituitary gland': 'Гипофиз', 'adrenal gland': 'Надпочечник', 'thymus': 'Тимус', 'uterus': 'Матка', 'ovary': 'Яичник', 'ovaries': 'Яичники',
    'vagina': 'Влагалище', 'testis': 'Яичко', 'prostate': 'Предстательная железа', 'eye': 'Глаз', 'left eye': 'Левый глаз', 'right eye': 'Правый глаз',
    'external ear': 'Наружное ухо', 'nose': 'Нос', 'skin': 'Кожа', 'tongue': 'Язык', 'tooth': 'Зуб', 'teeth': 'Зубы', 'diaphragm': 'Диафрагма',
    lungs: 'Лёгкие', kidneys: 'Почки', intestine: 'Кишечник', colon: 'Ободочная кишка', rectum: 'Прямая кишка',
    atrium: 'Предсердие', 'left atrium': 'Левое предсердие', 'right atrium': 'Правое предсердие',
    ventricle: 'Желудочек сердца', 'left ventricle': 'Левый желудочек сердца', 'right ventricle': 'Правый желудочек сердца',
    aorta: 'Аорта', artery: 'Артерия', vein: 'Вена', 'blood vessel': 'Кровеносный сосуд', 'heart valve': 'Клапан сердца',
    'aortic valve': 'Аортальный клапан', 'mitral valve': 'Митральный клапан', bronchi: 'Бронхи',
    cerebellum: 'Мозжечок', 'cerebral cortex': 'Кора головного мозга', 'spinal cord': 'Спинной мозг',
    hippocampus: 'Гиппокамп', hypothalamus: 'Гипоталамус', 'left ovary': 'Левый яичник', 'right ovary': 'Правый яичник',
    'left adrenal gland': 'Левый надпочечник', 'right adrenal gland': 'Правый надпочечник', testes: 'Яички', testicles: 'Яички',
    'lymph node': 'Лимфатический узел', 'salivary gland': 'Слюнная железа', 'mammary gland': 'Молочная железа',
    'urinary system': 'Мочевыделительная система', 'urinary tract': 'Мочевыводящие пути', larynx: 'Гортань', pharynx: 'Глотка',
    'segment of artery': 'Сегмент артерии', 'variant artery': 'Вариантная артерия',
    anastomosis: 'Анастомоз', 'vascular anastomosis': 'Сосудистый анастомоз', 'arterial anastomosis': 'Артериальный анастомоз',
    'venous anastomosis': 'Венозный анастомоз', 'ascending aorta': 'Восходящая аорта', 'arch of aorta': 'Дуга аорты',
    'descending aorta': 'Нисходящая аорта', 'abdominal aorta': 'Брюшная аорта', 'common carotid artery': 'Общая сонная артерия',
    'right common carotid artery': 'Правая общая сонная артерия', 'left common carotid artery': 'Левая общая сонная артерия',
    'internal carotid artery': 'Внутренняя сонная артерия', 'right internal carotid artery': 'Правая внутренняя сонная артерия',
    'left internal carotid artery': 'Левая внутренняя сонная артерия', 'subclavian artery': 'Подключичная артерия',
    'right subclavian artery': 'Правая подключичная артерия', 'left subclavian artery': 'Левая подключичная артерия',
    'vertebral artery': 'Позвоночная артерия', 'right vertebral artery': 'Правая позвоночная артерия',
    'left vertebral artery': 'Левая позвоночная артерия', 'internal thoracic artery': 'Внутренняя грудная артерия',
    'right internal thoracic artery': 'Правая внутренняя грудная артерия', 'left internal thoracic artery': 'Левая внутренняя грудная артерия',
    'brachiocephalic artery': 'Плечеголовной ствол', 'brachiocephalic vein': 'Плечеголовная вена',
    'right brachiocephalic vein': 'Правая плечеголовная вена', 'left brachiocephalic vein': 'Левая плечеголовная вена',
    'coronary sinus': 'Коронарный синус', 'great cardiac vein': 'Большая вена сердца', 'middle cardiac vein': 'Средняя вена сердца',
    'small cardiac vein': 'Малая вена сердца', 'superior vena cava': 'Верхняя полая вена', 'inferior vena cava': 'Нижняя полая вена',
    'trunk of right coronary artery': 'Ствол правой коронарной артерии', 'trunk of left coronary artery': 'Ствол левой коронарной артерии',
    'right conus artery': 'Правая артерия конуса сердца', 'marginal branch of right coronary artery': 'Краевая ветвь правой коронарной артерии',
    'arterial system': 'Артериальная система', 'venous system': 'Венозная система', 'vascular system': 'Сосудистая система',
    'arterial tree': 'Артериальное дерево', 'venous tree': 'Венозное дерево', 'vascular tree': 'Сосудистое дерево',
    'gastric artery': 'Желудочная артерия', 'left gastric artery': 'Левая желудочная артерия', 'right gastric artery': 'Правая желудочная артерия',
    'anterior gastric artery': 'Передняя желудочная артерия', 'posterior gastric artery': 'Задняя желудочная артерия',
    'artery of stomach': 'Артерия желудка', 'arteries of stomach': 'Артерии желудка', 'arterial system of stomach': 'Артериальная система желудка',
    'thoracic aorta': 'Грудная аорта', 'pulmonary artery': 'Лёгочная артерия', 'pulmonary vein': 'Лёгочная вена',
    'carotid artery': 'Сонная артерия', 'femoral artery': 'Бедренная артерия', 'femoral vein': 'Бедренная вена',
    'brachial artery': 'Плечевая артерия', 'radial artery': 'Лучевая артерия', 'ulnar artery': 'Локтевая артерия',
    'renal artery': 'Почечная артерия', 'renal vein': 'Почечная вена', 'hepatic artery': 'Печёночная артерия',
    'hepatic vein': 'Печёночная вена', 'splenic artery': 'Селезёночная артерия', 'splenic vein': 'Селезёночная вена',
    'coronary artery': 'Коронарная артерия', 'coronary arteries': 'Коронарные артерии', 'coronary vein': 'Коронарная вена',
    'posterior vein of left ventricle': 'Задняя вена левого желудочка',
    'first anterior ventricular branch of right coronary artery': 'Первая передняя желудочковая ветвь правой коронарной артерии',
    'first posterior ventricular branch of right coronary artery': 'Первая задняя желудочковая ветвь правой коронарной артерии',
    'posterior interventricular branch of right coronary artery': 'Задняя межжелудочковая ветвь правой коронарной артерии',
    'diagonal branch of anterior descending branch of left coronary artery': 'Диагональная ветвь передней нисходящей ветви левой коронарной артерии',
    'circumflex branch of left coronary artery': 'Огибающая ветвь левой коронарной артерии',
    'left posterior inferior cerebellar artery': 'Левая задняя нижняя мозжечковая артерия',
    'right posterior inferior cerebellar artery': 'Правая задняя нижняя мозжечковая артерия',
    'cavity of right ventricle': 'Полость правого желудочка сердца', 'cavity of left ventricle': 'Полость левого желудочка сердца',
    'cavity of right atrium': 'Полость правого предсердия', 'cavity of left atrium': 'Полость левого предсердия',
    'wall of right atrium': 'Стенка правого предсердия', 'wall of left atrium': 'Стенка левого предсердия',
    'pineal body': 'Эпифиз', 'medulla oblongata': 'Продолговатый мозг', 'optic chiasm': 'Зрительный перекрёст',
    'central canal of spinal cord': 'Центральный канал спинного мозга', 'corpus cavernosum of penis': 'Пещеристое тело полового члена',
    'corpus spongiosum of penis': 'Губчатое тело полового члена',
};
const RUSSIAN_EXPLANATIONS: Record<string, string> = {
    heart: 'Сердце работает как мышечный насос: правая половина направляет кровь к лёгким, левая — по большому кругу кровообращения.',
    brain: 'Головной мозг обрабатывает сигналы органов чувств и участвует в движении, памяти, речи и регуляции функций организма.',
    liver: 'Печень перерабатывает питательные вещества, образует желчь и синтезирует белки, которые переносятся кровью.',
    stomach: 'Желудок перемешивает пищу с желудочным соком и постепенно передаёт её в двенадцатиперстную кишку.',
    spleen: 'Селезёнка фильтрует кровь, удаляет старые клетки крови и участвует в иммунных реакциях.',
    pancreas: 'Поджелудочная железа вырабатывает пищеварительные ферменты и гормоны, в том числе инсулин и глюкагон.',
    'urinary bladder': 'Мочевой пузырь накапливает мочу, которая поступает из почек по мочеточникам.',
    trachea: 'Трахея соединяет гортань с бронхами. Хрящевые кольца помогают поддерживать её просвет открытым.',
    uterus: 'Матка — мышечный орган, слизистая оболочка которого меняется в течение менструального цикла.',
    ovary: 'Яичники содержат созревающие яйцеклетки и вырабатывают гормоны, включая эстроген и прогестерон.',
    vagina: 'Влагалище соединяет шейку матки с наружной частью половых путей.',
    kidney: 'Почки фильтруют кровь и помогают регулировать объём жидкости, соли и кислотно-щелочной баланс.',
    'left kidney': 'Почки фильтруют кровь и помогают регулировать объём жидкости, соли и кислотно-щелочной баланс.',
    'right kidney': 'Почки фильтруют кровь и помогают регулировать объём жидкости, соли и кислотно-щелочной баланс.',
};
const ORGAN_MATCHERS: Array<[
    string,
    RegExp
]> = [
    ['brain', /brain|cerebr|cerebell|hippocamp|hypothalam|amygdala|neuraxis|third ventricle|fourth ventricle|lateral ventricle/i],
    ['heart', /heart|cardiac|myocard|ventricle|atrium|aortic valve|mitral valve/i],
    ['trachea', /trachea|tracheal/i],
    ['lungs', /lung|pulmon|bronch|alveol|respiratory tract/i],
    ['liver', /liver|hepatic|hepatobiliary/i],
    ['gallbladder', /gallbladder|biliary|gall duct|bile duct/i],
    ['stomach', /stomach|gastric/i],
    ['appendix', /appendix|appendiceal/i],
    ['intestines', /intestin|duoden|jejun|ileum|colon|cecum|bowel|rectum/i],
    ['kidneys', /kidney|renal|nephro|ureter/i],
    ['pancreas', /pancre|insulin/i],
    ['spleen', /spleen|splen/i],
    ['bladder', /bladder|urinary|urethra/i],
    ['esophagus', /esophag|oesophag/i],
    ['thyroid', /thyroid/i],
    ['pituitary', /pituitary|hypophys/i],
    ['adrenal', /adrenal|suprarenal/i],
    ['thymus', /thymus|thymic/i],
    ['salivary-glands', /salivary|submandibular gland|parotid gland/i],
    ['eyes', /eyeball|eye|retina|cornea|optic nerve|ocular/i],
    ['ears', /ear|cochlea|auditory|tympanic/i],
    ['nose', /nose|nasal|olfactory/i],
    ['skin', /skin|epiderm|dermis|integument/i],
    ['tongue', /tongue|lingual/i],
    ['teeth', /tooth|teeth|dental/i],
    ['uterus', /uterus|uterine|endometrium/i],
    ['ovaries', /ovary|ovarian/i],
    ['vagina', /vagina|vaginal/i],
    ['testes', /testis|testicle|testicular/i],
    ['prostate', /prostate|prostatic/i],
];
function russianName(name: string): string {
    const key = name.toLocaleLowerCase().replaceAll('_', ' ').replace(/\s+/g, ' ').trim();
    const wikiKey = WIKIPEDIA_NAME_ALIASES[key] || key;
    const wikiLabel = WIKIPEDIA_ORGANS[wikiKey]?.label;
    return NAME_TRANSLATIONS[key] || (wikiLabel ? wikiLabel[0].toLocaleUpperCase('ru-RU') + wikiLabel.slice(1) : translateKnownAnatomyWords(key) || name);
}
function organKeyForName(name: string): string | null {
    const vascular = /\b(?:artery|arterial|vein|venous|vessel|vascular)\b/i.test(name);
    const heartVessel = /\b(?:coronary|cardiac|heart|myocard)\w*/i.test(name);
    if (vascular && !heartVessel)
        return null;
    if (vascular && heartVessel)
        return 'heart';
    return ORGAN_MATCHERS.find(([, pattern]) => pattern.test(name))?.[0] || null;
}
const ANATOMY_WORD_TRANSLATIONS: Record<string, string> = {
    left: 'левая', right: 'правая', anterior: 'передняя', posterior: 'задняя', superior: 'верхняя', inferior: 'нижняя',
    upper: 'верхняя', lower: 'нижняя', middle: 'средняя', medial: 'медиальная', lateral: 'латеральная', proximal: 'проксимальная',
    distal: 'дистальная', internal: 'внутренняя', external: 'наружная', superficial: 'поверхностная', deep: 'глубокая', common: 'общая',
    proper: 'собственная', central: 'центральная', dorsal: 'тыльная', palmar: 'ладонная', plantar: 'подошвенная', basal: 'базальная',
    apical: 'верхушечная', pulmonary: 'лёгочная', hepatic: 'печёночная', renal: 'почечная', coronary: 'коронарная', cerebral: 'мозговая',
    bronchial: 'бронхиальная', segmental: 'сегментарная', subsegmental: 'подсегментарная', first: 'первая', second: 'вторая', third: 'третья',
    fourth: 'четвёртая', fifth: 'пятая', artery: 'артерия', vein: 'вена', branch: 'ветвь', segment: 'сегмент', part: 'часть', tree: 'дерево',
    trunk: 'ствол', vessel: 'сосуд', organ: 'орган', system: 'система', muscle: 'мышца', bone: 'кость', cartilage: 'хрящ', nerve: 'нерв',
    gland: 'железа', duct: 'проток', lobe: 'доля', wall: 'стенка', cavity: 'полость', valve: 'клапан', leaflet: 'створка', cusp: 'створка',
    atrium: 'предсердие', ventricle: 'желудочек', cerebellum: 'мозжечок', hippocampus: 'гиппокамп', liver: 'печень', stomach: 'желудок',
    kidney: 'почка', spleen: 'селезёнка', pancreas: 'поджелудочная железа', lung: 'лёгкое', lungs: 'лёгкие', bronchi: 'бронхи', bronchus: 'бронх',
    intestine: 'кишка', colon: 'ободочная кишка', rectum: 'прямая кишка', esophagus: 'пищевод', trachea: 'трахея', bladder: 'мочевой пузырь',
    thyroid: 'щитовидная железа', pituitary: 'гипофиз', adrenal: 'надпочечник', thymus: 'тимус', skin: 'кожа', eye: 'глаз', ear: 'ухо', nose: 'нос',
    tongue: 'язык', tooth: 'зуб', teeth: 'зубы', phalanx: 'фаланга', finger: 'палец', toe: 'палец стопы', foot: 'стопа', hand: 'кисть', head: 'голова',
    neck: 'шея', rib: 'ребро', vertebra: 'позвонок', tendon: 'сухожилие', ligament: 'связка', fascia: 'фасция', gyrus: 'извилина', larynx: 'гортань',
    pharynx: 'глотка', biliary: 'желчная', tributary: 'приток', set: 'группа',
    secondary: 'вторичная', longus: 'длинная', brevis: 'короткая', rectus: 'прямая', oblique: 'косая', flexor: 'сгибатель', extensor: 'разгибатель',
    adductor: 'приводящая', abductor: 'отводящая', major: 'большая', minor: 'малая', capitis: 'головы', digitorum: 'пальцев', carpi: 'запястья',
    pollicis: 'большого пальца', hallucis: 'большого пальца стопы', minimi: 'мизинца', digiti: 'пальца', thoracic: 'грудная', cervical: 'шейная',
    lumbar: 'поясничная', intercostal: 'межрёберная', interosseous: 'межкостная', vertebral: 'позвоночная', femoral: 'бедренная', brachial: 'плечевая',
    radial: 'лучевая', ulnar: 'локтевая', carotid: 'сонная', iliac: 'подвздошная', epigastric: 'надчревная', phrenic: 'диафрагмальная',
    temporal: 'височная', occipital: 'затылочная', frontal: 'лобная', parietal: 'теменная', nasal: 'носовая', lacrimal: 'слёзная', optic: 'зрительная',
    auditory: 'слуховая', choroid: 'сосудистая оболочка', retina: 'сетчатка', cornea: 'роговица', iris: 'радужка', lens: 'хрусталик', medulla: 'мозговое вещество',
    oblongata: 'продолговатый мозг', spinal: 'спинной', cord: 'мозг', fossa: 'ямка', peduncle: 'ножка', lamina: 'пластинка',
    hemisphere: 'полушарие', tuber: 'бугор', chiasm: 'перекрёст', canal: 'канал', joint: 'сустав', disk: 'диск', tissue: 'ткань',
    sub: 'под', supra: 'над', circumflex: 'огибающая', recurrent: 'возвратная', transverse: 'поперечная', investing: 'покрывающая', intervertebral: 'межпозвоночный',
    subdivision: 'подразделение', digital: 'пальцевая', portal: 'воротная', genicular: 'коленная', costal: 'рёберная', bronchopulmonary: 'бронхолёгочная',
    acromial: 'акромиальная', tibial: 'большеберцовая', skeleton: 'скелет', incisor: 'резец', premolar: 'премоляр', molar: 'коренной зуб',
    humeral: 'плечевая', girdle: 'пояс', compartment: 'отсек', metacarpal: 'пястная кость', metatarsal: 'плюсневая кость', symphysis: 'симфиз',
    zone: 'зона', free: 'свободная', descending: 'нисходящая', anatomical: 'анатомическая', region: 'область', ring: 'кольцо', long: 'длинная',
    thoracis: 'грудной клетки', brachii: 'плеча', femoris: 'бедра', pectoral: 'грудная', pectoralis: 'грудная мышца', thoraco: 'грудной', forearm: 'предплечье',
    neuraxis: 'нейроось', ocular: 'глазная', olfactory: 'обонятельная',
    cerebellar: 'мозжечковая', interventricular: 'межжелудочковая', ileum: 'подвздошная кишка', jejunum: 'тощая кишка', little: 'мизинца',
    cardiac: 'сердечная', division: 'ветвь', arteries: 'артерии', veins: 'вены', lingular: 'язычковая', arytenoid: 'черпаловидная',
    marginal: 'краевая', ventricular: 'желудочковая', callosomarginal: 'мозолисто-краевая', index: 'указательный', sulcus: 'борозда',
    penis: 'половой член', levator: 'поднимающая', perforating: 'прободающая', colic: 'ободочная', cervicis: 'шеи', caudate: 'хвостатая',
    body: 'тело', radialis: 'лучевая', diagonal: 'диагональная', hepatovenous: 'печёночно-венозная', collateral: 'коллатеральная',
    lumbrical: 'червеобразная', seventh: 'седьмая', cuneiform: 'клиновидная', septal: 'перегородочная', deltoid: 'дельтовидная',
    teres: 'круглая', sixth: 'шестая', colliculus: 'холмик', ciliary: 'ресничная', ulnaris: 'локтевая', pancreaticoduodenal: 'поджелудочно-двенадцатиперстная',
    arteria: 'артерия', precentral: 'предцентральная', biceps: 'двуглавая', pharyngeal: 'глоточная', aorta: 'аорта', median: 'срединная',
    communicating: 'соединительная', thyrohyoid: 'щитоподъязычная', short: 'короткая', scalenus: 'лестничная', scapular: 'лопаточная',
    constrictor: 'сжиматель', conus: 'конус', obturator: 'запирательная', iliocostalis: 'подвздошно-рёберная', semispinalis: 'полуостистая',
    tarsal: 'предплюсневая', serratus: 'зубчатая', tendinous: 'сухожильная', opponens: 'противопоставляющая', indicis: 'указательного пальца',
    paracentral: 'парацентральная', suprarenal: 'надпочечниковая', pancreatic: 'поджелудочная', gluteus: 'ягодичная', choroidal: 'сосудистая',
    vastus: 'широкая', rotator: 'вращатель', fibularis: 'малоберцовая', membrane: 'перепонка', frontobasal: 'лобно-основная',
    mesenteric: 'брыжеечная', longissimus: 'длиннейшая', pronator: 'пронатор', trapezius: 'трапециевидная', triceps: 'трёхглавая',
    cricothyroid: 'перстнещитовидная', anterolateral: 'переднелатеральная', branches: 'ветви', papillary: 'сосочковая', small: 'малая',
    thyro: 'щитовидная', splenic: 'селезёночная', digastric: 'двубрюшная', fibular: 'малоберцовая', ileocolic: 'подвздошно-ободочная',
    subcostal: 'подрёберная', geniculate: 'коленчатая', stylohyoid: 'шилоподъязычная', gluteal: 'ягодичная', subclavian: 'подключичная',
    stria: 'полоска', spinalis: 'остистая', great: 'большая', splenial: 'селезёнковая', splenius: 'ременная', pericallosal: 'околомозолистая',
    midbrain: 'средний мозг', interspinales: 'межостистые', ascending: 'восходящая',
    arch: 'дуга', venous: 'венозная', tract: 'путь', superficialis: 'поверхностная', carpal: 'запястная', tibialis: 'большеберцовая',
    quadratus: 'квадратная', thumb: 'большой палец', thoracodorsal: 'грудоспинная', thalamus: 'таламус', check: 'удерживающая',
    rhomboid: 'ромбовидная', testicular: 'яичковая', clavicular: 'ключичная', saphenous: 'подкожная', sesamoid: 'сесамовидная',
    nasociliary: 'носоресничная', gemellus: 'близнецовая', gastrocnemius: 'икроножная', terminalis: 'концевая', tenth: 'десятая',
    gastric: 'желудочная', costarum: 'рёбер', tensor: 'напрягающая', crico: 'перстневидная', ganglion: 'ганглий', eyelid: 'веко',
    ethmoidal: 'решётчатая', suprascapular: 'надлопаточная', subscapular: 'подлопаточная', eighth: 'восьмая', canine: 'клык',
    insular: 'островковая', capsule: 'капсула', levatores: 'мышцы-подниматели', intermediate: 'промежуточная', plate: 'пластинка',
    lumborum: 'поясницы', palatini: 'нёбная', orbital: 'глазничная', ani: 'заднего прохода', veli: 'мягкого нёба', angular: 'угловая',
    medius: 'средняя', oculomotor: 'глазодвигательный', obliquus: 'косая', ninth: 'девятая', minimus: 'наименьшая',
    musculophrenic: 'мышечно-диафрагмальная', ophthalmic: 'глазная', lateralis: 'латеральная', eleventh: 'одиннадцатая', pontine: 'моста',
    calcaneal: 'пяточная', popliteal: 'подколенная', postcentral: 'постцентральная', princeps: 'главная', brachium: 'плечо',
    intertransversarius: 'межпоперечная мышца', big: 'большой', interossei: 'межкостные', intertransversarii: 'межпоперечные мышцы',
    axillary: 'подмышечная', posteromedial: 'заднемедиальная', sacral: 'крестцовая', forebrain: 'передний мозг', iliococcygeus: 'подвздошно-копчиковая',
    sphincter: 'сфинктер', puborectalis: 'лобково-прямокишечная', ileal: 'подвздошная', sphenoid: 'клиновидная', palpebrae: 'века',
    raphe: 'шов', fornix: 'свод', pubococcygeus: 'лобково-копчиковая', abdominal: 'брюшная', tricuspid: 'трёхстворчатый',
    coccygeus: 'копчиковая', colli: 'шеи', commissure: 'спайка', vena: 'вена', ureteric: 'мочеточниковая', corpus: 'тело',
    taenia: 'лента', twelfth: 'двенадцатая', celiac: 'чревная', aortic: 'аортальный', anal: 'анальная', brachiocephalic: 'плечеголовная',
    superioris: 'верхней', accessory: 'добавочная', cava: 'полая', postcommunicating: 'посткоммуникационная', plexus: 'сплетение',
    precuneal: 'предклинная', triquetral: 'трёхгранная', polar: 'полюсная', precommunicating: 'предкоммуникационная', trochlear: 'блоковая',
    ureter: 'мочеточник', ulna: 'локтевая кость', popliteus: 'подколенная мышца', platysma: 'подкожная мышца шеи', trochlea: 'блок',
    pons: 'мост', vermian: 'червя', pedis: 'стопы', pisiform: 'гороховидная кость', wrist: 'запястье', navicular: 'ладьевидная кость',
    accessorius: 'добавочный', nucleus: 'ядро', omohyoid: 'лопаточно-подъязычная', palatine: 'нёбная', palatopharyngeus: 'нёбно-глоточная',
    pallidus: 'бледный', palmaris: 'ладонная', parahippocampal: 'парагиппокампальная', patella: 'надколенник', pectineus: 'гребенчатая',
    piriformis: 'грушевидная', plantaris: 'подошвенная', prefrontal: 'префронтальная', profundus: 'глубокая', psoas: 'поясничная',
    pterygomandibular: 'крыловидно-нижнечелюстная', pudendal: 'половая', putamen: 'скорлупа', radius: 'лучевая кость', rectal: 'прямокишечная',
    network: 'сеть', nasolacrimal: 'носослёзная', mylohyoid: 'челюстно-подъязычная', mitral: 'митральный', interspinalis: 'межостистая',
    jaw: 'челюсть', jugular: 'яремная', lake: 'слёзное озеро', latae: 'широкая', laterobasal: 'латеробазальная', leg: 'голень', limb: 'конечность',
    lobule: 'долька', retinaculum: 'удерживатель', longi: 'длинные', magnus: 'большая', main: 'главный', mammillary: 'сосцевидный', matter: 'вещество',
    maxilla: 'верхняя челюсть', maximus: 'наибольшая', medialis: 'медиальная', mediobasal: 'медиобазальная', medullaris: 'мозговой', lunate: 'полулунная',
    sac: 'мешок', salpingopharyngeus: 'трубно-глоточная', sartorius: 'портняжная', suspensory: 'подвешивающая', talus: 'таранная кость',
    temporo: 'височный', terminal: 'концевой', tertius: 'третий', testis: 'яичко', thalamogeniculate: 'таламоколенчатая',
    thalamoperforating: 'таламопроникающая', thyrocervical: 'щитошейный', supratrochlear: 'надблоковая', tibia: 'большеберцовая кость',
    trapezium: 'кость-трапеция', trapezoid: 'трапециевидная кость', vesicle: 'пузырёк', viii: 'восьмой', vitreous: 'стекловидное тело',
    vocal: 'голосовой', vocalis: 'голосовая', white: 'белое', with: 'с', transversus: 'поперечная', interpeduncular: 'межножковая',
};
function translateKnownAnatomyWords(name: string): string | null {
    const tokens = name.split(/\s+/).filter(Boolean);
    if (!tokens.some(token => ANATOMY_WORD_TRANSLATIONS[token] || ANATOMY_WORD_TRANSLATIONS[token.replace(/[^a-z-]/gi, '')]))
        return null;
    const genitive: Record<string, string> = { left: 'левой', right: 'правой', anterior: 'передней', posterior: 'задней', superior: 'верхней', inferior: 'нижней', middle: 'средней', medial: 'медиальной', lateral: 'латеральной', coronary: 'коронарной', venous: 'венозной', artery: 'артерии', vein: 'вены', heart: 'сердца', ventricle: 'желудочка', atrium: 'предсердия', muscle: 'мышцы', bone: 'кости', nerve: 'нерва', gland: 'железы', liver: 'печени', stomach: 'желудка', kidney: 'почки', spleen: 'селезёнки', pancreas: 'поджелудочной железы', lung: 'лёгкого', tree: 'дерева', branch: 'ветви', wall: 'стенки', cavity: 'полости', ileum: 'подвздошной кишки', jejunum: 'тощей кишки', sulcus: 'борозды', penis: 'полового члена', body: 'тела' };
    let afterOf = false;
    const result = tokens.map(token => {
        const lower = token.toLocaleLowerCase('en-US');
        if (lower === 'of') {
            afterOf = true;
            return '';
        }
        const word = lower.replace(/[^a-z-]/gi, '');
        const value = afterOf ? genitive[word] : undefined;
        const translated = value || ANATOMY_WORD_TRANSLATIONS[word];
        return translated || token;
    }).filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    return result.replace(/^\p{L}/u, value => value.toLocaleUpperCase('ru-RU'));
}
function localizedExplanation(name: string, systemId: SystemId): string {
    const key = name.toLocaleLowerCase().replaceAll('_', ' ').replace(/\s+/g, ' ').trim();
    const exact = RUSSIAN_EXPLANATIONS[key];
    return exact || SYSTEM_EXPLANATIONS_RU[systemId];
}
const WIKIPEDIA_ORGANS: Record<string, {
    label: string;
    title: string;
}> = {
    heart: { label: 'сердце', title: 'Сердце' }, brain: { label: 'головной мозг', title: 'Головной мозг' },
    lungs: { label: 'лёгкие', title: 'Лёгкие' }, liver: { label: 'печень', title: 'Печень' }, stomach: { label: 'желудок', title: 'Желудок человека' },
    intestines: { label: 'кишечник', title: 'Кишечник' }, kidneys: { label: 'почки', title: 'Почка человека' }, pancreas: { label: 'поджелудочная железа', title: 'Поджелудочная железа' },
    spleen: { label: 'селезёнка', title: 'Селезёнка' }, gallbladder: { label: 'жёлчный пузырь', title: 'Жёлчный пузырь' },
    bladder: { label: 'мочевой пузырь', title: 'Мочевой пузырь' }, esophagus: { label: 'пищевод', title: 'Пищевод человека' }, trachea: { label: 'трахея', title: 'Трахея' },
    thyroid: { label: 'щитовидная железа', title: 'Щитовидная железа' }, pituitary: { label: 'гипофиз', title: 'Гипофиз человека' },
    adrenal: { label: 'надпочечники', title: 'Надпочечники' }, thymus: { label: 'тимус', title: 'Тимус' }, 'salivary-glands': { label: 'слюнные железы', title: 'Слюнные железы' },
    eyes: { label: 'глаза', title: 'Глаз' }, ears: { label: 'уши', title: 'Ухо' }, nose: { label: 'нос', title: 'Нос' }, skin: { label: 'кожа', title: 'Кожа' },
    tongue: { label: 'язык', title: 'Язык (анатомия)' }, teeth: { label: 'зубы', title: 'Зуб (биология)' }, appendix: { label: 'аппендикс', title: 'Червеобразный отросток' },
    uterus: { label: 'матка', title: 'Матка человека' }, ovaries: { label: 'яичники', title: 'Яичники' }, vagina: { label: 'влагалище', title: 'Влагалище' },
    testes: { label: 'яички', title: 'Яички' }, prostate: { label: 'предстательная железа', title: 'Предстательная железа' },
};
const WIKIPEDIA_NAME_ALIASES: Record<string, string> = {
    lung: 'lungs', kidney: 'kidneys', intestine: 'intestines', bowel: 'intestines', 'urinary bladder': 'bladder',
    'gall bladder': 'gallbladder', 'thyroid gland': 'thyroid', 'pituitary gland': 'pituitary', 'adrenal gland': 'adrenal',
    'salivary gland': 'salivary-glands', eye: 'eyes', ear: 'ears', tooth: 'teeth', testis: 'testes', testicle: 'testes',
};
function wikipediaUrl(organKey: string | null): string | null {
    const page = organKey ? WIKIPEDIA_ORGANS[organKey] : null;
    return page ? `https://ru.wikipedia.org/wiki/${encodeURIComponent(page.title)}` : null;
}
function formatDate(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime()))
        return '';
    return new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' }).format(date);
}
function ChannelAvatar({ src, name, className = 'channel-avatar' }: {
    src?: string;
    name: string;
    className?: string;
}) {
    const [failed, setFailed] = useState(false);
    useEffect(() => setFailed(false), [src]);
    if (!src || failed) {
        const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part.slice(0, 1)).join('').toLocaleUpperCase('ru-RU') || '?';
        return <span className="channel-avatar-fallback" aria-label={`Канал: ${name}`} title={name}>{initials}</span>;
    }
    const smallAvatarUrl = src.replace(/=s\d+/, '=s96');
    return <img className={className} src={smallAvatarUrl} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)}/>;
}
const VIDEO_SYSTEMS: Record<string, SystemId[]> = {
    heart: ['cardiac', 'arterial', 'venous'], brain: ['nervous'], lungs: ['respiratory'], trachea: ['respiratory'],
    liver: ['digestive'], stomach: ['digestive'], intestines: ['digestive'], pancreas: ['digestive'], gallbladder: ['digestive'],
    esophagus: ['digestive'], 'salivary-glands': ['digestive'], tongue: ['digestive', 'sensory'], teeth: ['digestive'], appendix: ['digestive'],
    kidneys: ['urinary'], bladder: ['urinary'], spleen: ['lymphatic'], thymus: ['lymphatic'],
    thyroid: ['endocrine'], pituitary: ['endocrine'], adrenal: ['endocrine'],
    eyes: ['sensory'], ears: ['sensory'], nose: ['sensory'], skin: ['integumentary'],
    uterus: ['reproductive'], ovaries: ['reproductive'], vagina: ['reproductive'], testes: ['reproductive'], prostate: ['reproductive'],
};
export default function Home() {
    const detailTitle = useRef<HTMLHeadingElement>(null);
    const videoSectionRef = useRef<HTMLElement>(null);
    const videoLoadMoreRef = useRef<HTMLDivElement>(null);
    const [atlas, setAtlas] = useState<Atlas | null>(null);
    const [state, setState] = useState(BASE_STATE);
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState('');
    const [panel, setPanel] = useState<'layers' | 'search' | null>(null);
    const [details, setDetails] = useState(false);
    const [about, setAbout] = useState(false);
    const [siteMenu, setSiteMenu] = useState(false);
    const [query, setQuery] = useState('');
    const [chosen, setChosen] = useState<Concept | null>(null);
    const [videoSnapshot, setVideoSnapshot] = useState<VideoSnapshot | null>(null);
    const [videoError, setVideoError] = useState(false);
    const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
    const [visibleVideoCount, setVisibleVideoCount] = useState(8);
    const [videoOnly, setVideoOnly] = useState(true);
    const [theme, setTheme] = useState<'light' | 'dark'>(() => {
        try {
            return typeof window !== 'undefined' && window.localStorage.getItem('scitopus-human-atlas-theme') === 'dark' ? 'dark' : 'light';
        }
        catch {
            return 'light';
        }
    });
    useEffect(() => {
        document.documentElement.dataset.theme = theme;
        try {
            window.localStorage.setItem('scitopus-human-atlas-theme', theme);
        }
        catch { }
    }, [theme]);
    useEffect(() => {
        const abort = new AbortController();
        setProgress(0);
        setError('');
        setAtlas(null);
        setChosen(null);
        setDetails(false);
        setState(BASE_STATE);
        fetch(publicAsset('/models/atlas.json'), { signal: abort.signal })
            .then(response => {
            if (!response.ok)
                throw new Error('Не удалось загрузить каталог анатомических структур.');
            return response.json();
        })
            .then(data => setAtlas(data as Atlas))
            .catch(caught => {
            if (caught.name !== 'AbortError')
                setError(caught.message || 'Не удалось загрузить модель.');
        });
        return () => abort.abort();
    }, []);
    useEffect(() => {
        const abort = new AbortController();
        fetch(publicAsset('/data/scitopus-organ-videos.json'), { signal: abort.signal })
            .then(response => {
            if (!response.ok)
                throw new Error('Video snapshot unavailable');
            return response.json();
        })
            .then(data => setVideoSnapshot(data as VideoSnapshot))
            .catch(caught => {
            if (caught.name !== 'AbortError')
                setVideoError(true);
        });
        return () => abort.abort();
    }, []);
    useEffect(() => {
        const key = (event: KeyboardEvent) => {
            if (event.key === '/' && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement)) {
                event.preventDefault();
                setQuery('');
                setPanel('search');
                setDetails(false);
            }
        };
        window.addEventListener('keydown', key);
        return () => window.removeEventListener('keydown', key);
    }, []);
    useEffect(() => {
        if (!siteMenu)
            return;
        const close = (event: KeyboardEvent) => { if (event.key === 'Escape')
            setSiteMenu(false); };
        window.addEventListener('keydown', close);
        return () => window.removeEventListener('keydown', close);
    }, [siteMenu]);
    const parts = useMemo(() => new Map(atlas?.parts.map(part => [part.id, part])), [atlas]);
    const counts = useMemo(() => Object.fromEntries(SYSTEMS.map(system => [system.id, atlas?.parts.filter(part => part.system === system.id).length ?? 0])), [atlas]);
    const activeSystems = SYSTEMS.filter(system => counts[system.id] > 0);
    const selectedParts = state.selected.map(id => parts.get(id)).filter((part): part is NonNullable<typeof part> => Boolean(part));
    const selected = selectedParts[0];
    const system = SYSTEMS.find(item => item.id === selected?.system);
    const visibleCount = atlas?.parts.filter(partVisibility(state)).length ?? 0;
    const results = useMemo(() => {
        if (!atlas)
            return [];
        const term = query.toLocaleLowerCase().trim();
        if (!term)
            return ['heart', 'brain', 'liver', 'stomach', 'spleen', 'pancreas', 'urinary bladder', 'trachea'].map(name => atlas.concepts.find(concept => concept.name.toLowerCase() === name)).filter((item): item is Concept => Boolean(item));
        return atlas.concepts.filter(concept => concept.name.toLowerCase().includes(term) || russianName(concept.name).toLocaleLowerCase().includes(term) || concept.id.toLowerCase().includes(term)).sort((a, b) => a.name.length - b.name.length).slice(0, 80);
    }, [atlas, query]);
    const videoById = useMemo(() => new Map(videoSnapshot?.videos.map(video => [video.videoId, video]) || []), [videoSnapshot]);
    const systemsWithVideos = useMemo(() => {
        const result = new Set<SystemId>();
        for (const [organKey, organs] of Object.entries(videoSnapshot?.organs ?? {})) {
            if (organs.videoIds.length)
                VIDEO_SYSTEMS[organKey]?.forEach(id => result.add(id));
        }
        return result;
    }, [videoSnapshot]);
    const shownSystems = videoOnly && videoSnapshot ? activeSystems.filter(item => systemsWithVideos.has(item.id)) : activeSystems;
    const activeOrganKey = organKeyForName(chosen?.name || selected?.name || '');
    const activeOrganVideos = activeOrganKey ? videoSnapshot?.organs[activeOrganKey] : undefined;
    const matchingVideos = activeOrganVideos?.videoIds.map(id => videoById.get(id)).filter((item): item is AtlasVideo => Boolean(item)) || [];
    const activeVideo = activeVideoId ? videoById.get(activeVideoId) : undefined;
    const wikipedia = wikipediaUrl(activeOrganKey);
    const choose = (concept: Concept) => {
        setChosen(concept);
        setState(current => ({ ...current, selected: concept.elements, hiddenParts: current.hiddenParts.filter(id => !concept.elements.includes(id)), isolate: false, rotate: false }));
        setActiveVideoId(null);
        setVisibleVideoCount(8);
        setDetails(true);
        setPanel(null);
    };
    const choosePart = (id: string) => {
        const part = parts.get(id);
        if (!part)
            return;
        setChosen({ id: part.conceptId, name: part.name, elements: [id] });
        setState(current => ({ ...current, selected: [id], hiddenParts: current.hiddenParts.filter(hiddenId => hiddenId !== id), isolate: false, rotate: false }));
        setActiveVideoId(null);
        setVisibleVideoCount(8);
        setDetails(true);
        setPanel(null);
    };
    const toggle = (id: SystemId) => {
        setDetails(false);
        setActiveVideoId(null);
        setState(current => ({ ...current, selected: [], isolate: false, visible: current.visible.includes(id) ? current.visible.filter(value => value !== id) : [...current.visible, id] }));
    };
    const reset = () => {
        setState(current => ({ ...BASE_STATE, reset: current.reset + 1 }));
        setChosen(null);
        setActiveVideoId(null);
        setDetails(false);
        setPanel(null);
    };
    const openPanel = (next: 'layers' | 'search') => {
        if (next === 'search' && panel !== 'search')
            setQuery('');
        setDetails(false);
        setActiveVideoId(null);
        setPanel(current => current === next ? null : next);
    };
    useEffect(() => {
        const sentinel = videoLoadMoreRef.current;
        const root = videoSectionRef.current?.closest('.detail-scroll') ?? null;
        if (!sentinel || activeVideoId || visibleVideoCount >= matchingVideos.length)
            return;
        const observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) {
                observer.disconnect();
                setVisibleVideoCount(current => Math.min(current + 8, matchingVideos.length));
            }
        }, { root, rootMargin: '220px 0px' });
        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [activeVideoId, visibleVideoCount, matchingVideos.length, chosen?.id]);
    return <main className={`studio ${theme === 'dark' ? 'theme-dark' : ''}`}>
    {atlas && <AnatomyScene atlas={atlas} theme={theme} videoRevision={videoSnapshot?.snapshotAt || ''} searchOpen={panel === 'search'} state={{ ...state, inspectorOpen: details && selectedParts.length > 0 }} onSelect={choosePart} getDisplayName={russianName} getVideoCount={name => { const key = organKeyForName(name); return key ? videoSnapshot?.organs[key]?.videoIds.length ?? 0 : 0; }} onProgress={number => { setProgress(number); if (number === 100)
        setError(''); }} onError={setError}/>}
    <div className="vignette"/>

    <header className="st-topbar atlas-topbar">
      <div className="atlas-topbar-identity"><a href="https://scitopus.com/" className="st-topbar-brand" aria-label="SciTopus — главная"><img src={publicAsset('/images/headerlogo.webp')} alt=""/><span>SciTopus</span></a><span className="atlas-topbar-label">Атлас человеческого тела</span></div>
      <nav id="atlas-site-menu" className={`st-topnav ${siteMenu ? 'mobile-open' : ''}`} aria-label="Основная навигация">
        <a href="https://scitopus.com/feed"><PlayCircle size={18}/><span>Лента</span></a>
        <a href="https://scitopus.com/youtube-list"><List size={18}/><span>Список</span></a>
        <a href="https://scitopus.com/channels"><UserRound size={18}/><span>Каналы</span></a>
        <a href="https://scitopus.com/interactive" aria-current="page"><CursorHandIcon size={18}/><span>Интерактив</span></a>
      </nav>
      <Button variant="ghost" className="atlas-menu-toggle" aria-label={siteMenu ? 'Закрыть меню' : 'Открыть меню'} aria-expanded={siteMenu} aria-controls="atlas-site-menu" onClick={() => setSiteMenu(value => !value)}>{siteMenu ? <X size={20}/> : <Menu size={20}/>}</Button>
    </header>

    <header className="identity">
      <h1>Атлас <em>человеческого тела</em><Badge variant="outline" className="edition">3D</Badge></h1>
      <div className="identity-meta">{atlas ? `${atlas.parts.length.toLocaleString('ru-RU')} структур` : '2 234 структуры'} <span>·</span> {videoSnapshot ? `${new Set(videoSnapshot.videos.map(video => video.videoId)).size.toLocaleString('ru-RU')} видео` : 'видео загружаются'}</div>
    </header>

    <nav className="top-actions" aria-label="Панели атласа">
      <Button variant="ghost" className={panel === 'search' ? 'active' : ''} onClick={() => openPanel('search')} aria-label="Найти структуру"><Search size={18}/><span>Найти структуру</span><kbd>/</kbd></Button>
      <Button variant="ghost" className="icon-button" aria-label="Об источниках атласа" onClick={() => { setDetails(false); setPanel(null); setAbout(true); }}><Info size={18}/></Button>
      <Button variant="ghost" className="icon-button theme-toggle" aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'} title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'} onClick={() => setTheme(value => value === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun size={18}/> : <Moon size={18}/>}</Button>
    </nav>

    <section className={`layers-panel glass ${panel === 'layers' ? 'mobile-open' : ''}`} aria-label="Анатомические системы">
      <div className="panel-heading"><span>Системы</span><Button variant="ghost" className="mobile-only icon-button" onClick={() => setPanel(null)} aria-label="Закрыть системы"><X size={18}/></Button><Badge variant="secondary" className="desktop-only small-number">{shownSystems.length}</Badge></div>
      <div className="layer-presets">
        <Button variant="ghost" aria-pressed={activeSystems.length > 0 && !state.isolate && state.hiddenParts.length === 0 && activeSystems.every(item => state.visible.includes(item.id))} onClick={() => setState(current => showAllSystems(current, activeSystems.map(item => item.id)))}>Все</Button>
        <Button variant="ghost" aria-pressed={state.visible.length === 1 && state.visible[0] === 'skeletal'} onClick={() => setState(current => ({ ...current, selected: [], isolate: false, visible: ['skeletal'] }))}>Скелет</Button>
        <Button variant="ghost" aria-pressed={state.visible.length === 6 && ['cardiac', 'respiratory', 'digestive', 'urinary', 'endocrine', 'reproductive'].every(id => state.visible.includes(id as SystemId))} onClick={() => setState(current => ({ ...current, selected: [], isolate: false, visible: ['cardiac', 'respiratory', 'digestive', 'urinary', 'endocrine', 'reproductive'] }))}>Органы</Button>
      </div>
      <div className="video-only-filter"><span>Системы с видео</span><Switch checked={videoOnly} onCheckedChange={setVideoOnly} aria-label="Показывать только системы с видео"/></div>
      <div className="system-list">{shownSystems.map(item => <div className={`system-row ${state.visible.includes(item.id) ? 'enabled' : ''}`} key={item.id}>
        <Button variant="ghost" className="system-name" title={`Показать только: ${SYSTEM_LABELS[item.id] || item.name}`} onClick={() => setState(current => ({ ...current, visible: [item.id], isolate: false, selected: [] }))}><span className="system-dot" style={{ background: item.color }}/>{SYSTEM_LABELS[item.id] || item.name}<span className="system-count">{counts[item.id]}</span></Button>
        <Switch checked={state.visible.includes(item.id)} onCheckedChange={() => toggle(item.id)} aria-label={`Показать: ${SYSTEM_LABELS[item.id] || item.name}`}/>
      </div>)}</div>
      {state.hiddenParts.length > 0 && <Button variant="ghost" className="restore-parts" onClick={() => setState(current => ({ ...current, hiddenParts: [] }))}>Вернуть скрытые элементы ({state.hiddenParts.length})</Button>}
      <div className="panel-foot"><span>{visibleCount.toLocaleString('ru-RU')} элементов</span><Button variant="ghost" onClick={() => setState(current => ({ ...current, visible: [], selected: [], isolate: false }))}>Скрыть всё</Button></div>
    </section>

    {panel === 'search' && <section className="search-panel glass" aria-label="Поиск анатомических структур">
      <div className="panel-heading"><span>Найти структуру</span><Button variant="ghost" className="icon-button" onClick={() => setPanel(null)} aria-label="Закрыть поиск"><X size={18}/></Button></div>
      <Combobox<Concept> items={results} value={null} onValueChange={value => { if (value)
            choose(value); }} inputValue={query} onInputValueChange={setQuery} itemToStringLabel={concept => russianName(concept.name)} filter={null} open onOpenChange={open => { if (!open)
            setPanel(null); }}>
        <ComboboxInput autoFocus placeholder="Сердце, печень, лёгкое…" aria-label="Поиск структур на русском или английском" showTrigger={false}/>
        <ComboboxContent className="anatomy-search-results"><ComboboxEmpty>Структуры не найдены.</ComboboxEmpty><ComboboxList>{(concept: Concept) => <ComboboxItem key={concept.id} value={concept}><span className="search-result-name">{russianName(concept.name)}</span><span className="small-number">{concept.elements.length} шт.</span></ComboboxItem>}</ComboboxList></ComboboxContent>
      </Combobox>
      <p className="search-note">{query ? 'Показаны первые 80 совпадений. Уточните запрос, чтобы найти меньшие структуры.' : 'Начните с крупного органа или введите название структуры.'}</p>
    </section>}

    <nav className="view-controls glass" aria-label="Управление камерой">
      {(['three-quarter', 'front', 'side', 'back'] as View[]).map((view, index) => <Button variant="ghost" key={view} className={state.view === view ? 'active' : ''} aria-pressed={state.view === view} disabled={state.explode > 0.8 && view !== 'front'} onClick={() => setState(current => ({ ...current, view, reset: current.reset + 1, rotate: false }))} title={['Три четверти', 'Спереди', 'Сбоку', 'Сзади'][index]} aria-label={['Три четверти', 'Спереди', 'Сбоку', 'Сзади'][index]}><span>{['¾', 'П', 'С', 'З'][index]}</span></Button>)}
      <i />
      <Button variant="ghost" disabled={state.explode >= 0.4} aria-label={state.rotate ? 'Остановить вращение' : 'Вращать модель'} title="Автовращение" className={state.rotate ? 'active' : ''} onClick={() => setState(current => ({ ...current, rotate: !current.rotate }))}>{state.rotate ? <Pause size={17}/> : <RotateCw size={18}/>}</Button>
      <Button variant="ghost" aria-label="Сбросить вид и слои" title="Сбросить" onClick={reset}><RotateCcw size={17}/></Button>
    </nav>

    <div className="scene-caption"><span className="caption-line"/><span>{state.isolate ? (chosen ? russianName(chosen.name) : 'ВЫБРАННАЯ СТРУКТУРА') : state.explode > 0.95 ? 'ВСЕ ЭЛЕМЕНТЫ МОДЕЛИ' : state.explode > 0.05 ? 'РАЗДЕЛЬНЫЙ ВИД' : 'МУЖСКАЯ СПРАВОЧНАЯ МОДЕЛЬ'}</span><span className="caption-line"/></div>

    <div className="bottom-dock glass">
      <Button variant="ghost" className="mobile-only dock-layers" onClick={() => openPanel('layers')} aria-label="Открыть системы"><Layers3 size={20}/><span>Системы</span></Button>
      <div className="explode-control"><div className="explode-label"><label id="explode-label">Разложение модели</label><output>{state.explode <= 0.005 ? 'Собрано' : state.explode >= 0.995 ? 'Разложено' : `${Math.round(state.explode * 100)}% разложено`}</output></div>
        <Slider aria-labelledby="explode-label" min={0} max={100} step={1} value={[state.explode * 100]} onValueChange={value => setState(current => ({ ...current, explode: (Array.isArray(value) ? value[0] : value) / 100, view: (Array.isArray(value) ? value[0] : value) > 80 ? 'front' : current.view, rotate: false }))}/>
        <div className="slider-endpoints"><span>Собрано</span><span>Разложено</span></div>
      </div>
      <Button variant="ghost" className="dock-reset" onClick={() => setState(current => ({ ...current, explode: current.explode > 0.5 ? 0 : 1, view: current.explode > 0.5 ? current.view : 'front', rotate: false }))} aria-label={state.explode > 0.5 ? 'Собрать анатомическую модель' : 'Разложить анатомическую модель'}><span className="dock-explode-icon">{state.explode > 0.5 ? <RotateCcw size={18}/> : <Layers3 size={18}/>}</span><span>{state.explode > 0.5 ? 'Собрать' : 'Разложить'}</span></Button>
    </div>

    <footer className="studio-footer"><span>{state.explode > 0.8 ? 'Перетаскивайте для перемещения' : 'Перетаскивайте для вращения'} <b>·</b> Сведите пальцы, чтобы приблизить <b>·</b> Нажмите на структуру, чтобы открыть</span></footer>

    {progress < 100 && !error && <div className="loading glass" role="status"><Activity size={18}/><div><strong>Загружаю анатомическую модель</strong><span>{progress}% · {atlas?.parts.length.toLocaleString('ru-RU') ?? '2 234'} элементов</span><div className="loading-track"><i style={{ width: `${progress}%` }}/></div></div></div>}
    {error && <div className="loading glass error" role="alert"><p>{error}</p><Button variant="ghost" onClick={() => location.reload()}>Перезагрузить</Button></div>}

    <Sheet open={details && selectedParts.length > 0} modal={false} disablePointerDismissal onOpenChange={open => { setDetails(open); if (!open)
        setActiveVideoId(null); }}>
      <SheetContent initialFocus={detailTitle} className={`detail-sheet glass ${state.isolate ? 'is-isolated' : ''}`} showCloseButton>
        {activeVideo ? <div className="atlas-video-active">
          <Button variant="ghost" className="atlas-video-back" onClick={() => setActiveVideoId(null)}><ArrowLeft size={16}/> К органу</Button>
          <div className="atlas-video-frame"><iframe title={activeVideo.title} src={`https://www.youtube-nocookie.com/embed/${activeVideo.videoId}?autoplay=1&rel=0`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/></div>
          <h3>{activeVideo.title}</h3><div className="atlas-video-channel"><ChannelAvatar src={activeVideo.channelAvatarUrl} name={activeVideo.channelName}/>{activeVideo.channelName}{activeVideo.publishedAt ? ` · ${formatDate(activeVideo.publishedAt)}` : ''}</div>
        </div> : <>
          <div className="detail-header"><div className="detail-accent" style={{ background: system?.color }}/><div className="eyebrow">{system ? SYSTEM_LABELS[system.id] || system.name : 'АНАТОМИЯ'}</div><div className="structure-title-row"><SheetTitle ref={detailTitle} tabIndex={-1} className="structure-title">{chosen ? russianName(chosen.name) : ''}</SheetTitle><Button variant="ghost" className="organ-video-count" title={videoSnapshot ? `Показать ${matchingVideos.length} видео по этой структуре` : 'Показать видео по этой структуре'} aria-label={videoSnapshot ? `Показать ${matchingVideos.length} видео по этой структуре` : 'Показать видео по этой структуре'} onClick={() => videoSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })}><Play size={15} fill="currentColor"/><span>{videoSnapshot ? matchingVideos.length : '…'}</span></Button></div>{wikipedia && <a className="wikipedia-link" href={wikipedia} target="_blank" rel="noreferrer"><img className="wikipedia-mark" src={publicAsset('/images/wikipedia.ico')} alt=""/><span>Википедия</span></a>}</div>
          <div className="detail-scroll" key={`${chosen?.id}-${state.isolate}`}>
            <SheetDescription className="structure-description">{chosen && selected ? localizedExplanation(chosen.name, selected.system) : ''}</SheetDescription>
            <div className="structure-meta"><span>Идентификатор<strong>{chosen?.id}</strong></span><span>Выбрано частей<strong>{state.selected.length.toLocaleString('ru-RU')}</strong></span></div>

            {chosen && <section ref={videoSectionRef} className="scitopus-video-section" aria-label={`Видео SciTopus: ${russianName(chosen.name)}`}>
              <div className="scitopus-video-heading"><h3>Видео SciTopus · {videoSnapshot ? matchingVideos.length.toLocaleString('ru-RU') : '…'}</h3></div>
              {videoError ? <p className="scitopus-video-empty">Не удалось загрузить список видео.</p> : !videoSnapshot ? <p className="scitopus-video-empty">Загружаю список видео…</p> : matchingVideos.length === 0 ? <p className="scitopus-video-empty">В базе пока нет роликов, которые удалось связать с этой структурой.</p> : <>
                <div className="scitopus-video-list">{matchingVideos.slice(0, visibleVideoCount).map(video => <button className="scitopus-video-card" type="button" key={video.videoId} onClick={() => setActiveVideoId(video.videoId)}>
                  <span className="scitopus-video-thumb"><img src={video.thumbnailUrl || `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`} alt="" loading="lazy"/><Play size={17}/></span>
                  <span className="scitopus-video-copy"><strong title={video.title}>{video.title}</strong><span className="scitopus-channel-row"><ChannelAvatar src={video.channelAvatarUrl} name={video.channelName}/><small title={video.channelName}>{video.channelName}</small></span></span>
                </button>)}</div>
                {visibleVideoCount < matchingVideos.length && <div ref={videoLoadMoreRef} className="video-load-sentinel" aria-hidden="true"/>}
                <div className="scitopus-video-updated">Снимок каталога: {formatDate(videoSnapshot.snapshotAt)}</div>
              </>}
            </section>}

            {selectedParts.length > 1 && <div className="member-list"><h3>Входящие структуры</h3>{selectedParts.slice(0, 50).map(part => <Button variant="ghost" key={part.id} onClick={() => choosePart(part.id)}><span>{russianName(part.name)}</span><ChevronRight size={14}/></Button>)}{selectedParts.length > 50 && <p>Ещё {selectedParts.length - 50} элементов.</p>}</div>}
          </div>
          <div className="detail-actions"><Button className={`primary-action ${state.isolate ? 'active' : ''}`} onClick={() => setState(current => ({ ...current, isolate: !current.isolate, explode: 0 }))}><Focus size={18}/>{state.isolate ? 'Показать остальную модель' : 'Оставить только это'}<ChevronRight size={16}/></Button><Button variant="ghost" className="secondary-action hide-selected" onClick={() => { setState(hideSelectedParts); setChosen(null); setDetails(false); }}>Убрать элемент</Button><Button variant="ghost" className="secondary-action" onClick={() => { setState(current => ({ ...current, selected: [], isolate: false })); setDetails(false); }}>Снять выделение</Button></div>
        </>}
      </SheetContent>
    </Sheet>

    <Sheet open={about} onOpenChange={setAbout}><SheetContent className="about-sheet glass"><SheetTitle className="structure-title">Источники и состав</SheetTitle><SheetDescription><strong>Почему нет женской версии?</strong><br />Потому что в оригинале автора этой версии пока нет.</SheetDescription>
      <div className="about-copy">
        <p className="about-updated">Обновлено: 19 ноября 2026</p>
        <p><strong>Модель · BodyParts3D 4.0</strong><br />2 234 отдельных сетки и 3 432 анатомических понятия. Исходные данные принадлежат базе BodyParts3D, которую ведёт Database Center for Life Science (DBCLS), лицензия CC BY 4.0. Сетки упрощены для работы в браузере, а группы и цвета настроил автор приложения.</p>
        <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html" target="_blank" rel="noreferrer">Лицензия и источник BodyParts3D</a>
        <p><strong>Автор приложения и адаптаций · Ashe Magalhaes (ashemag)</strong><br />Интерфейс, интерактивная 3D-сцена, раскладка элементов и упрощение геометрии. Исходный код распространяется по MIT.</p>
        <a href="https://github.com/ashemag/human-atlas" target="_blank" rel="noreferrer">Исходный код и подробная атрибуция</a>
        <p>Это мужская справочная модель. Она не показывает все особенности человеческого тела и предназначена для знакомства с анатомией, а не для диагностики или медицинских решений.</p>
      </div>
    </SheetContent></Sheet>
  </main>;
}
