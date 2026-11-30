// Автоматически собрано и проверено (29.11.2026, 17:49:02)
// Произведений: 39 | Вылечено цитат: 204 | Вылечено слов/якорей: 39 | Исправлено ключей: 90 | Цензура: 9 | Отсеяно: 183

export interface Character {
  id: string;
  name?: string;
  surname?: string;
  patronymic?: string;
  role: string;
  action?: string;
  anchor?: string;
  acts?: boolean;
}

export interface Phrase {
  quote: string;
  speakerId: string;
  aboutId?: string;
}

export interface Hook {
  word: string;
  rare: boolean;
  leadsTo: string;
  isName?: boolean;
}

export interface Relation {
  fromId: string;
  kind: string;
  targetName: string;
  acceptedAnswers?: string[];
}

export interface Situation {
  id: string;
  text: string;
  anchor: string;
  answerId: string;
}

export interface Work {
  id: string;
  author: string;
  title: string;
  file: string;
  displayName?: string;
  path: string;
  subdir: string;
  isStub?: boolean;
  characters: Character[];
  phrases: Phrase[];
  hooks: Hook[];
  relations: Relation[];
  situations?: Situation[];
}

export const WORKS: Work[] = [
  {
    "id": "bilenkin_misha_kuvakin",
    "author": "Д. А. Биленкин",
    "title": "Миша Кувакин и его монстры",
    "file": "bilenkin_misha_kuvakin.txt",
    "displayName": "Миша Кувакин и его монстры.txt",
    "path": "bilenkin/bilenkin_misha_kuvakin.txt",
    "subdir": "Биленкин",
    "characters": [
      {
        "id": "kuvakin",
        "name": "Миша",
        "surname": "Кувакин",
        "role": "молодой прославленный геноинженер, создатель искусственного подводного монстра",
        "acts": true,
        "action": "упускает с крючка крупного леща и год спустя привозит на озеро в сосуде выведенного им монстра, который ради потехи друзей чистит в воде грязную посуду, а утром ловит и приносит леща старому рыбаку",
        "anchor": "геноинженера"
      },
      {
        "id": "nes",
        "name": "Нес",
        "role": "рыжий пес породы колли, питомец критика",
        "acts": true,
        "action": "вальяжно расхаживает по берегу с палочкой в зубах, пятится от чистящего тарелки озерного чудища и на рассвете поднимает лагерь неистовым лаем",
        "anchor": "тарелочного"
      },
      {
        "id": "kritik",
        "role": "рыжеволосый критик, хозяин колли Неса",
        "acts": false
      },
      {
        "id": "fizik",
        "role": "бородатый физик, главный рыболов компании",
        "acts": false
      },
      {
        "id": "rasskazchik",
        "role": "рассказчик, товарищ Кувакина по летнему отдыху и рыбалке",
        "acts": false
      },
      {
        "id": "rybolov_starik",
        "role": "пожилой усатый рыболов в броднях и долгополом плаще",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "В добрые старые времена псам, между прочим, давали вылизывать тарелки.",
        "speakerId": "kuvakin",
        "aboutId": "nes"
      },
      {
        "quote": "люблю гуманитариев, так это за четкость формулировок!",
        "speakerId": "kuvakin"
      },
      {
        "quote": "Сопрягать надо, сопрягать, как говаривал Лев Толстой",
        "speakerId": "kuvakin"
      },
      {
        "quote": "А если при этом монстр помоет посуду, то тем",
        "speakerId": "kuvakin"
      },
      {
        "quote": "Берите, берите, оно",
        "speakerId": "kuvakin"
      },
      {
        "quote": "Вот мы и сделали монстрика, чтобы он выполнял функцию каниса...",
        "speakerId": "kuvakin"
      }
    ],
    "hooks": [
      {
        "word": "плазмографами",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "геноскопами",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "геноинженера",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "сардиночного",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "геноинженеров",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "ерш-малолетка",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "термобигудям",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "Генозародыши",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "целаканта",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "человекорыба",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "лягва",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "мать-кузьма",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "поадаптируется",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "монстрика",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "каниса",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "тарелочного",
        "rare": true,
        "leadsTo": "nes"
      },
      {
        "word": "споспешествует",
        "rare": true,
        "leadsTo": "nes"
      },
      {
        "word": "антигигиеничной",
        "rare": true,
        "leadsTo": "nes"
      },
      {
        "word": "тугодумно",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "апперцепциях",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "автоклав",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "Бродни",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "соминые",
        "rare": true,
        "leadsTo": "kuvakin"
      },
      {
        "word": "шваркнул",
        "rare": true,
        "leadsTo": "kuvakin"
      }
    ],
    "relations": [],
    "situations": [
      {
        "id": "bilenkin_misha_kuvakin_s1",
        "text": "Тоскуя на берегу над горой жирных сковородок и кастрюль, молодой ученый ворчит, что мимо тарелочного бастиона праздно гуляет с палочкой в зубах породистый рыжий пес.",
        "anchor": "тарелочного",
        "answerId": "nes"
      },
      {
        "id": "bilenkin_misha_kuvakin_s2",
        "text": "Пока соседи по берегу один за другим таскают крупную рыбу, на удочку прославленного геноинженера попадаются лишь мелкие плотвички да головастые ершики.",
        "anchor": "геноинженера",
        "answerId": "kuvakin"
      },
      {
        "id": "bilenkin_misha_kuvakin_s3",
        "text": "Приехав через год на то же озеро, изобретательный биолог приносит к воде сипящий автоклав и выпускает оттуда разлапистое существо, которое принимается чистить расставленные на дне тарелки.",
        "anchor": "автоклав",
        "answerId": "kuvakin"
      },
      {
        "id": "bilenkin_misha_kuvakin_s4",
        "text": "Услышав от рыжеволосого приятеля шутку, что его вычищенная чудищем посуда уплывет вместе с беглецом, невозмутимый творец отвечает, что пусть питомец пока спокойно поадаптируется в камышах.",
        "anchor": "поадаптируется",
        "answerId": "kuvakin"
      },
      {
        "id": "bilenkin_misha_kuvakin_s5",
        "text": "Забрав на рассвете из пасти озерного чудища пойманного леща и сунув добычу в карман ошеломленному старику, довольный создатель объясняет, что вывел подводного монстрика с рефлексом на скрип сапог.",
        "anchor": "монстрика",
        "answerId": "kuvakin"
      }
    ]
  },
  {
    "id": "bilenkin_princip_neopredelennosti",
    "author": "Д. А. Биленкин",
    "title": "Принцип неопределенности",
    "file": "bilenkin_princip_neopredelennosti.txt",
    "displayName": "Принцип неопределенности.txt",
    "path": "bilenkin/bilenkin_princip_neopredelennosti.txt",
    "subdir": "Биленкин",
    "characters": [
      {
        "id": "berg",
        "surname": "Берг",
        "role": "удачливый посланец из двадцать первого века, отправленный в средневековье под видом бродячего медника",
        "acts": true,
        "action": "находит в тринадцатом веке уцелевший после аварии блок антигравитатора, попадает в башню епископа вместо своего двойника, спасает обреченную на костер девушку и отправляет ее в будущее, сам навсегда оставаясь в прошлом",
        "anchor": "Хроноскаф"
      },
      {
        "id": "borozdin",
        "name": "Генка",
        "surname": "Бороздин",
        "role": "остроумный коллега Берга из двадцать первого века",
        "acts": false
      },
      {
        "id": "shiera",
        "name": "Шиэры",
        "role": "поэт будущего, чью строчку о неповторимости небес вспоминает Берг",
        "acts": false
      },
      {
        "id": "strazhnik",
        "role": "средневековый воин ночной стражи, схвативший Берга на улице",
        "acts": false
      },
      {
        "id": "episkop",
        "role": "сухой белоголовый старик в епископском облачении, приговоривший пленников к сожжению",
        "acts": false
      },
      {
        "id": "devushka_monahinya",
        "role": "юная узница в одежде монахини, возлюбленная Берга и мать его будущего ребенка",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Я не тот, за кого вы меня принимаете",
        "speakerId": "berg"
      },
      {
        "quote": "Мне этот отель не нравится",
        "speakerId": "berg"
      },
      {
        "quote": "Все верно: наша любовь особенная, какой не было и не будет.",
        "speakerId": "berg"
      }
    ],
    "hooks": [
      {
        "word": "темпоралики",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "техносфера",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "эмбриомашинами",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "оксиданом",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "бродяг-медников",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "дальнеродственные",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "Берклевского",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "хроновизоры",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "антигравитатора",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "антигравитатор",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "Цорн",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "синтепища",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "трехсвечник",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "Хроноскаф",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "хроноскафа",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "темпоральной",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "Макферсоны",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "Кресси",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "Брабант",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "Брабанта",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "инфракрасным",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "паноптикум",
        "rare": true,
        "leadsTo": "berg"
      },
      {
        "word": "тиглей",
        "rare": true,
        "leadsTo": "berg"
      }
    ],
    "relations": [
      {
        "fromId": "berg",
        "kind": "коллега по институту в двадцать первом веке",
        "targetName": "Бороздин"
      }
    ],
    "situations": [
      {
        "id": "bilenkin_princip_neopredelennosti_s1",
        "text": "Шагая по размокшей средневековой дороге после чистого неба будущего, пришелец понимает, что на привычный ему родной воздух наложила отпечаток техносфера с ее синтетикой и оксиданом.",
        "anchor": "оксиданом",
        "answerId": "berg"
      },
      {
        "id": "bilenkin_princip_neopredelennosti_s2",
        "text": "До аварии в грозовой туче историки будущего не рисковали отправлять людей в минувшие столетия, а запускали туда замаскированные под облака автоматические хроновизоры.",
        "anchor": "хроновизоры",
        "answerId": "berg"
      },
      {
        "id": "bilenkin_princip_neopredelennosti_s3",
        "text": "Сидя в углу средневекового кабачка и жуя жесткое мясо, совсем не похожее на мягкую пищу будущего, какое дает синтепища, гость наблюдает веселый обряд посвящения юноши в пивовары на липкой скамье.",
        "anchor": "синтепища",
        "answerId": "berg"
      },
      {
        "id": "bilenkin_princip_neopredelennosti_s4",
        "text": "Отперев пряжкой пояса замок старинного дома и подсвечивая комнату с фолиантами и чучелами, посланец находит в пыли под горном среди тиглей тяжелый оплавленный кристалл.",
        "anchor": "тиглей",
        "answerId": "berg"
      },
      {
        "id": "bilenkin_princip_neopredelennosti_s5",
        "text": "Убегая на рассвете от конной погони с собаками и понимая, что замаскированный под валун хроноскаф не поднимет двоих вместе с тяжелым кристаллом, путешественник отправляет любимую в будущее, а сам вываливается наружу в весну тринадцатого века.",
        "anchor": "хроноскаф",
        "answerId": "berg"
      }
    ]
  },
  {
    "id": "bilenkin_remont_elektronov",
    "author": "Д. А. Биленкин",
    "title": "«Ремонт электронов»",
    "file": "bilenkin_remont_elektronov.txt",
    "displayName": "«Ремонт электронов».txt",
    "path": "bilenkin/bilenkin_remont_elektronov.txt",
    "subdir": "Биленкин",
    "characters": [
      {
        "id": "suhov",
        "surname": "Сухов",
        "role": "космонавт звездолета, первым заметивший в пространстве огненную вывеску мастерской",
        "acts": true,
        "action": "обнаруживает левее Бетельгейзе гигантскую надпись «Ремонт электронов», расспрашивает автоматы о сути межгалактических кредитов и сгорает от стыда, узнав, что платой служит добро по совести",
        "anchor": "Бетельгейзе"
      },
      {
        "id": "tart",
        "surname": "Тарт",
        "role": "напарник Сухова по звездолету, горячий и решительный космонавт",
        "acts": true,
        "action": "приходит в восторг от обновления тел и корабля, а услышав требование уплатить восемнадцать кредитов, грозит взорвать звездолет вместе с ремонтной базой и позже укоряет себя за недостойную выходку",
        "anchor": "аннигилят"
      },
      {
        "id": "golos_remautomat",
        "role": "вежливый Голос ремонтных автоматов фирмы «Межгалактоуслуга»",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Здра-а-асьте - Новый год! - брякнул Тарт, вместе с креслом отъезжая",
        "speakerId": "tart"
      },
      {
        "quote": "Ну, поменять все эти ваши антиэнтропийные электроны на прежние?",
        "speakerId": "tart"
      },
      {
        "quote": "они не могут заменить кредиты?",
        "speakerId": "tart"
      },
      {
        "quote": "Какая-нибудь иная форма расплаты? Лунами или, например, унитазами?",
        "speakerId": "tart"
      },
      {
        "quote": "А ведь они правы по всем статьям",
        "speakerId": "suhov"
      }
    ],
    "hooks": [
      {
        "word": "кибермозг",
        "rare": true,
        "leadsTo": "suhov"
      },
      {
        "word": "чинят-починяют",
        "rare": true,
        "leadsTo": "suhov"
      },
      {
        "word": "Межгалактоуслуга",
        "rare": true,
        "leadsTo": "tart"
      },
      {
        "word": "сверхцивилизация",
        "rare": true,
        "leadsTo": "tart"
      },
      {
        "word": "миллионолетней",
        "rare": true,
        "leadsTo": "tart"
      },
      {
        "word": "энтропийными",
        "rare": true,
        "leadsTo": "tart"
      },
      {
        "word": "ремавтоматов",
        "rare": true,
        "leadsTo": "tart"
      },
      {
        "word": "антиэнтропийные",
        "rare": true,
        "leadsTo": "tart"
      },
      {
        "word": "Суперцивилизация",
        "rare": true,
        "leadsTo": "suhov"
      },
      {
        "word": "сверхцивилизацию",
        "rare": true,
        "leadsTo": "suhov"
      },
      {
        "word": "преуморительно",
        "rare": true,
        "leadsTo": "tart"
      },
      {
        "word": "аннигилят",
        "rare": true,
        "leadsTo": "tart"
      },
      {
        "word": "Бетельгейзе",
        "rare": true,
        "leadsTo": "suhov"
      },
      {
        "word": "парсека",
        "rare": true,
        "leadsTo": "suhov"
      },
      {
        "word": "рекламацию",
        "rare": true,
        "leadsTo": "tart"
      },
      {
        "word": "нуклеация",
        "rare": true,
        "leadsTo": "tart"
      },
      {
        "word": "побирушками",
        "rare": true,
        "leadsTo": "tart"
      },
      {
        "word": "апелляций",
        "rare": true,
        "leadsTo": "suhov"
      }
    ],
    "relations": [
      {
        "fromId": "tart",
        "kind": "напарник по экипажу звездолета",
        "targetName": "Сухов"
      }
    ],
    "situations": [
      {
        "id": "bilenkin_remont_elektronov_s1",
        "text": "Посмотрев после долгого перерыва в обзорный экран, космонавт теряет дар речи и молча указывает напарнику пальцем в пространство левее Бетельгейзе, где пылает нелепая вывеска.",
        "anchor": "Бетельгейзе",
        "answerId": "suhov"
      },
      {
        "id": "bilenkin_remont_elektronov_s2",
        "text": "Запросив бортовой кибермозг и убедившись, что двухпарсековая кириллическая вывеска посреди вакуума не является галлюцинацией, озадаченный звездолетчик спрашивает товарища, как им поступить.",
        "anchor": "кибермозг",
        "answerId": "suhov"
      },
      {
        "id": "bilenkin_remont_elektronov_s3",
        "text": "Узнав от невидимых мастеров, что у людей каждый тринадцатый электрон бракованный, да вдобавок подкачала нуклеация, ошарашенный пилот сомневается, поверят ли на родине такой претензии.",
        "anchor": "нуклеация",
        "answerId": "tart"
      },
      {
        "id": "bilenkin_remont_elektronov_s4",
        "text": "Не желая выглядеть галактическими побирушками без гроша в кармане, находчивый член экипажа просит заменить обновленные частицы обратно на старые, но узнает, что за это придется заплатить вдвое.",
        "anchor": "побирушками",
        "answerId": "tart"
      },
      {
        "id": "bilenkin_remont_elektronov_s5",
        "text": "Разъяренный хохотом невидимых собеседников над предложением расплатиться золотом или лунами, гордый землянин встает к пульту и грозит подорвать корабельный аннигилят вместе со всей мастерской.",
        "anchor": "аннигилят",
        "answerId": "tart"
      }
    ]
  },
  {
    "id": "bunin_antonovskie_yabloki",
    "author": "И. А. Бунин",
    "title": "Антоновские яблоки",
    "file": "bunin_antonovskie_yabloki.txt",
    "displayName": "Антоновские яблоки.txt",
    "path": "bunin/bunin_antonovskie_yabloki.txt",
    "subdir": "Бунин",
    "characters": [
      {
        "id": "nikolay",
        "name": "Николай",
        "role": "садовник-мещанин, ночной сторож в саду",
        "acts": true,
        "action": "ночью не спит у шалаша в саду и отвечает юному барину, где лежит ружьё",
        "anchor": "Потращайте"
      },
      {
        "id": "pankrat",
        "name": "Панкрат",
        "role": "древний старик из деревни Выселки",
        "acts": true,
        "action": "на вопрос барина о возрасте отвечает, что не знает, сколько ему лет, но уверяет, что хорошо помнит человека из давних времён",
        "anchor": "Аполлоновича"
      },
      {
        "id": "anna",
        "name": "Анна",
        "patronymic": "Герасимовна",
        "role": "помещица, тётка рассказчика",
        "acts": true,
        "action": "встречает гостя в своей старой усадьбе, выходит в большой шали и сначала угощает яблоками, а потом обедом",
        "anchor": "боль-барыня"
      },
      {
        "id": "arseniy",
        "name": "Арсений",
        "patronymic": "Семеныч",
        "role": "помещик-охотник, шурин рассказчика",
        "acts": true,
        "action": "после сытного обеда стреляет в зале, пугая гостей, а затем уезжает с ними на охоту",
        "anchor": "арапником"
      },
      {
        "id": "narrator",
        "role": "рассказчик",
        "acts": false
      },
      {
        "id": "agafya",
        "name": "Агафья",
        "role": "старуха из Выселок",
        "acts": false
      },
      {
        "id": "platon",
        "name": "Платон",
        "patronymic": "Аполлонович",
        "role": "давний знакомый барина",
        "acts": false
      },
      {
        "id": "savely",
        "name": "Савелий",
        "role": "богатый мужик",
        "acts": false
      },
      {
        "id": "ignat",
        "name": "Игнат",
        "role": "богатый мужик",
        "acts": false
      },
      {
        "id": "dron",
        "name": "Дрон",
        "role": "богатый мужик",
        "acts": false
      },
      {
        "id": "lukerya",
        "name": "Лукерья",
        "role": "кухарка",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Нам нельзя-с спать. А, должно, уж поздно?",
        "speakerId": "nikolay"
      },
      {
        "quote": "Как же-с, батюшка, - явственно помню.",
        "speakerId": "pankrat"
      },
      {
        "quote": "Ну, однако, нечего терять золотое время!",
        "speakerId": "arseniy"
      },
      {
        "quote": "Жалко, что промахнулся!",
        "speakerId": "arseniy"
      }
    ],
    "hooks": [
      {
        "word": "тархане",
        "rare": true,
        "leadsTo": "nikolay"
      },
      {
        "word": "объелся",
        "rare": true,
        "leadsTo": "pankrat"
      },
      {
        "word": "могикане",
        "rare": true,
        "leadsTo": "anna"
      },
      {
        "word": "форейтором",
        "rare": true,
        "leadsTo": "anna"
      },
      {
        "word": "Гремячий",
        "rare": true,
        "leadsTo": "arseniy"
      },
      {
        "word": "бархатных",
        "rare": true,
        "leadsTo": "arseniy"
      }
    ],
    "relations": [],
    "situations": [
      {
        "id": "bunin_antonovskie_yabloki_s1",
        "text": "Хозяин дома после сытного обеда палит из револьвера в зале, пугая собаку и гостей, и тут же шутливо-важно читает стихи.",
        "anchor": "шутливо-важно",
        "answerId": "arseniy"
      },
      {
        "id": "bunin_antonovskie_yabloki_s2",
        "text": "Ночью в саду юный барин спрашивает у сторожа, где оружие, подхватывает одностволку и стреляет в небо, а сторож просит пугать ещё, потому что кто-то опять обтряс груши на валу.",
        "anchor": "одностволку",
        "answerId": "nikolay"
      }
    ]
  },
  {
    "id": "bunin_tanka",
    "author": "И. А. Бунин",
    "title": "Танька",
    "file": "bunin_tanka.txt",
    "displayName": "Танька.txt",
    "path": "bunin/bunin_tanka.txt",
    "subdir": "Бунин",
    "characters": [
      {
        "id": "tanka",
        "name": "Танька",
        "role": "маленькая девочка из бедной крестьянской семьи",
        "acts": true,
        "action": "голодная девочка тайком уходит из дома, чтобы не просить еды у матери, и попадает в господский дом",
        "anchor": "съерзывала"
      },
      {
        "id": "vaska",
        "name": "Васька",
        "role": "младший брат Таньки",
        "acts": true,
        "action": "спит рядом с сестрой на печи и ворчит, что мать заставляет их долго спать вместо ужина",
        "anchor": "домовой-то"
      },
      {
        "id": "marya",
        "name": "Марья",
        "role": "мать семейства",
        "acts": true,
        "action": "бегает по дворам за куском хлеба, плачет от нищеты и каждый день отправляет голодных детей играть на пруду",
        "anchor": "полудновала"
      },
      {
        "id": "korney",
        "name": "Корней",
        "role": "отец семейства, портной",
        "acts": true,
        "action": "торгуется с лошадниками, но в итоге вынужден продать лошадь за гроши",
        "anchor": "побалакаем"
      },
      {
        "id": "taldykin",
        "surname": "Талдыкин",
        "role": "лошадник-мещанин",
        "acts": true,
        "action": "придирчиво осматривает чужую лошадь, насмехается над её возрастом и сбивает цену",
        "anchor": "Поскореича"
      },
      {
        "id": "pavel",
        "name": "Павел",
        "patronymic": "Антоныч",
        "role": "старый одинокий барин",
        "acts": true,
        "action": "увозит замёрзшую девочку в свою усадьбу, поит чаем, играет ей на гитаре и задумывается о её судьбе",
        "anchor": "Качугу"
      },
      {
        "id": "egor",
        "name": "Егор",
        "role": "господский работник, кучер",
        "acts": true,
        "action": "везёт барина из города, теряет кнут и по приказу идёт назад пешком",
        "anchor": "прививочки"
      },
      {
        "id": "strannik",
        "role": "странник",
        "acts": false
      },
      {
        "id": "kozel",
        "name": "Козел",
        "role": "сосед, дал краюшку хлеба",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Бери, пока дурак попадается, бери, говорят тебе!",
        "speakerId": "taldykin"
      },
      {
        "quote": "Так не стара? Твой дед не ездил венчаться на ней?",
        "speakerId": "taldykin"
      },
      {
        "quote": "Не мои они, побереги, полцены брать не приходится",
        "speakerId": "korney"
      },
      {
        "quote": "Все дворы еще до рассвету обегала",
        "speakerId": "marya"
      },
      {
        "quote": "Ваське не дам, а как мать заголосит, ей дам",
        "speakerId": "tanka",
        "aboutId": "vaska"
      },
      {
        "quote": "я отца видел, гостинчика привез от него.",
        "speakerId": "pavel",
        "aboutId": "korney"
      },
      {
        "quote": "Что-й-то бог даст нам на весну в саду: прививочки, кажись, все целы",
        "speakerId": "egor"
      }
    ],
    "hooks": [
      {
        "word": "обабурился",
        "rare": true,
        "leadsTo": "taldykin"
      },
      {
        "word": "мопса",
        "rare": true,
        "leadsTo": "taldykin"
      },
      {
        "word": "кстинах",
        "rare": true,
        "leadsTo": "korney"
      },
      {
        "word": "прижукнулась",
        "rare": true,
        "leadsTo": "tanka"
      },
      {
        "word": "облучок",
        "rare": true,
        "leadsTo": "egor"
      },
      {
        "word": "краюшечку",
        "rare": true,
        "leadsTo": "marya"
      }
    ],
    "relations": [
      {
        "fromId": "egor",
        "kind": "работник",
        "targetName": "Павел Антоныч"
      }
    ],
    "situations": [
      {
        "id": "bunin_tanka_s1",
        "text": "Покупатель лошади насмешливо спрашивает продавца, не возил ли дед на ней венчаться, и предлагает за неё одиннадцать желтеньких.",
        "anchor": "желтеньких",
        "answerId": "taldykin"
      },
      {
        "id": "bunin_tanka_s2",
        "text": "Хозяин усадьбы снимает со стены гитару и играет задремавшей девочке несколько мелодий, последней - Зореньку, а потом задумывается, какая судьба её ждёт.",
        "anchor": "Зореньку",
        "answerId": "pavel"
      }
    ]
  },
  {
    "id": "bunin_sosny",
    "author": "И. А. Бунин",
    "title": "Сосны",
    "file": "bunin_sosny.txt",
    "displayName": "Сосны.txt",
    "path": "bunin/bunin_sosny.txt",
    "subdir": "Бунин",
    "characters": [
      {
        "id": "mitrofan",
        "name": "Митрофан",
        "role": "сотский, деревенский охотник",
        "acts": true
      },
      {
        "id": "fedosya",
        "name": "Федосья",
        "role": "работница в доме рассказчика",
        "acts": true,
        "action": "вечером заходит к рассказчику, зевает, вспоминает прежние метели и тревожится, как бы муж не замёрз в дороге",
        "anchor": "Федосья"
      },
      {
        "id": "anton",
        "name": "Антон",
        "role": "брат умершего",
        "acts": true
      },
      {
        "id": "timoshka",
        "name": "Тимошка",
        "role": "парень, читающий над покойным",
        "acts": true,
        "action": "читает вслух над телом умершего в избе",
        "anchor": "Тимошка"
      },
      {
        "id": "pashka",
        "name": "Пашка",
        "role": "деревенский простак",
        "acts": true,
        "action": "идёт по заснеженной деревне за бочкой с водой",
        "anchor": "водовозкой"
      },
      {
        "id": "anyutka",
        "name": "Анютка",
        "role": "девочка из дома рассказчика",
        "acts": false
      },
      {
        "id": "svyashchennik",
        "role": "священник",
        "acts": false
      },
      {
        "id": "rasskazchik",
        "role": "рассказчик",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Зимних дён больше вспоминается, а все тоже похожи друг на дружку.",
        "speakerId": "mitrofan"
      },
      {
        "quote": "Сколько годов я тут прожил и все не нажился...",
        "speakerId": "mitrofan"
      },
      {
        "quote": "Вот и не угадали! А я было про мужика своего загадала.",
        "speakerId": "fedosya"
      },
      {
        "quote": "Эх, кабы и завтра так же! Ладно бы похоронили!",
        "speakerId": "anton",
        "aboutId": "mitrofan"
      }
    ],
    "hooks": [
      {
        "word": "бирюзово-серыми",
        "rare": true,
        "leadsTo": "mitrofan"
      },
      {
        "word": "коленкором",
        "rare": true,
        "leadsTo": "mitrofan"
      },
      {
        "word": "старичка-карлика",
        "rare": true,
        "leadsTo": "pashka"
      }
    ],
    "relations": [],
    "situations": [
      {
        "id": "bunin_sosny_s1",
        "text": "Родственник покойного приходит к рассказчику за досками для гроба и уносит на плече одну тяжёлую тесину.",
        "anchor": "тесину",
        "answerId": "anton"
      },
      {
        "id": "bunin_sosny_s2",
        "text": "Рассказчик вспоминает умершего деревенского охотника, который всю жизнь покорно делал, что велено, словно в батраках у судьбы.",
        "anchor": "батраках",
        "answerId": "mitrofan"
      }
    ]
  },
  {
    "id": "bunin_belaya_loshad",
    "author": "И. А. Бунин",
    "title": "Белая лошадь",
    "file": "bunin_belaya_loshad.txt",
    "displayName": "Белая лошадь.txt",
    "path": "bunin/bunin_belaya_loshad.txt",
    "subdir": "Бунин",
    "characters": [
      {
        "id": "marya",
        "name": "Марья",
        "patronymic": "Яковлевна",
        "role": "жена землемера",
        "acts": true
      },
      {
        "id": "nifont",
        "name": "Нифонт",
        "role": "сельский священник",
        "acts": true,
        "action": "выслушивает рассказ о ночном видении и спокойно отвечает, что в этих краях бывает и не такое",
        "anchor": "мышиного"
      },
      {
        "id": "vasilisa",
        "name": "Василиса",
        "role": "солдатка, работница в усадьбе",
        "acts": true,
        "action": "выходит на стук перед рассветом и сообщает хозяину, что в доме все здоровы",
        "anchor": "Василиса"
      },
      {
        "id": "pavlik",
        "name": "Павлик",
        "role": "десятилетний сын",
        "acts": true,
        "action": "играет в палисаднике и целится из лука в воробьёв",
        "anchor": "штанишки"
      },
      {
        "id": "ivan_pavlovich",
        "name": "Иван",
        "patronymic": "Павлович",
        "role": "сосед",
        "acts": false
      },
      {
        "id": "zemlemer",
        "role": "землемер, главный герой",
        "acts": false
      },
      {
        "id": "kotik",
        "name": "Котик",
        "role": "младший сын",
        "acts": false
      },
      {
        "id": "devochka",
        "role": "дочь железнодорожного будочника",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Здравствуйте, здравствуйте, Юрий Милославский!",
        "speakerId": "nifont"
      },
      {
        "quote": "Слышали, как бычок-то подковал Ивана Павлова?",
        "speakerId": "nifont"
      },
      {
        "quote": "Боже, какие мои дети пошлые! Опять босиком!",
        "speakerId": "marya"
      },
      {
        "quote": "У тебя всё ни при чем! Ты уже привык потакать им!",
        "speakerId": "marya"
      }
    ],
    "hooks": [
      {
        "word": "пря-ямо",
        "rare": true,
        "leadsTo": "marya"
      },
      {
        "word": "заправляю",
        "rare": true,
        "leadsTo": "marya"
      },
      {
        "word": "енотовую",
        "rare": true,
        "leadsTo": "nifont"
      },
      {
        "word": "томная",
        "rare": true,
        "leadsTo": "vasilisa"
      }
    ],
    "relations": [
      {
        "fromId": "pavlik",
        "kind": "сын",
        "targetName": "Марья Яковлевна"
      }
    ],
    "situations": [
      {
        "id": "bunin_belaya_loshad_s1",
        "text": "Сельский священник в ответ на рассказ о ночном видении говорит, что бывает и не такое, и вспоминает, как его работники слышали за стеной сарая блеяние «бя-я», хотя козлов он никогда не держал.",
        "anchor": "бя-я",
        "answerId": "nifont"
      },
      {
        "id": "bunin_belaya_loshad_s2",
        "text": "Хозяйка дома рассказывает мужу о ссоре с соседом и о том, что бог того покарал: у соседа внезапно пал бык бланжевого цвета.",
        "anchor": "бланжевого",
        "answerId": "marya"
      }
    ]
  },
  {
    "id": "bunin_aleksey_alekseich",
    "author": "И. А. Бунин",
    "title": "Алексей Алексеич",
    "file": "bunin_aleksey_alekseich.txt",
    "displayName": "Алексей Алексеич.txt",
    "path": "bunin/bunin_aleksey_alekseich.txt",
    "subdir": "Бунин",
    "characters": [
      {
        "id": "aleksey",
        "name": "Алексей",
        "patronymic": "Алексеич",
        "role": "петербургский светский остроумец",
        "acts": true,
        "action": "на ужине в обществе острит и сыплет старинными изречениями, на другой день едет к врачу и по дороге домой умирает",
        "anchor": "стрекочущу"
      },
      {
        "id": "potekhin",
        "surname": "Потехин",
        "role": "врач, грубоватый и угрюмый",
        "acts": true,
        "action": "принимает больного после долгого ожидания, молча осматривает его, выписывает рецепт и отказывается что-либо предсказывать",
        "anchor": "свинцово-густоволосую"
      },
      {
        "id": "knyaginya",
        "role": "старинная подруга Алексея Алексеича",
        "acts": false
      },
      {
        "id": "gornichnaya",
        "role": "горничная доктора",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Э, княгиня, что за счеты. Пить умереть и не пить умереть.",
        "speakerId": "aleksey"
      },
      {
        "quote": "Ничего-то вы, княгиня, не знаете, даже слушать страшно.",
        "speakerId": "aleksey"
      },
      {
        "quote": "По-моему, это не картина, а яичница с луком, не стихи, а рубленая проза",
        "speakerId": "potekhin"
      }
    ],
    "hooks": [
      {
        "word": "богатыреват",
        "rare": true,
        "leadsTo": "aleksey"
      },
      {
        "word": "неупиваемый",
        "rare": true,
        "leadsTo": "aleksey"
      },
      {
        "word": "сдрейфил",
        "rare": true,
        "leadsTo": "aleksey"
      },
      {
        "word": "лонгшезами",
        "rare": true,
        "leadsTo": "potekhin"
      },
      {
        "word": "десятипудовой",
        "rare": true,
        "leadsTo": "potekhin"
      }
    ],
    "relations": [
      {
        "fromId": "potekhin",
        "kind": "врач",
        "targetName": "Алексей Алексеич"
      },
      {
        "fromId": "aleksey",
        "kind": "пациент",
        "targetName": "Потехин"
      }
    ],
    "situations": [
      {
        "id": "bunin_aleksey_alekseich_s1",
        "text": "Болтливый светский щёголь, сидя в приёмной у врача, не верит, что доктор уехал на консультацию, и подозревает, что тот просто отдыхает после завтрака.",
        "anchor": "отдыхает",
        "answerId": "aleksey"
      },
      {
        "id": "bunin_aleksey_alekseich_s2",
        "text": "Угрюмый врач молча пишет рецепт, а когда пациент просит прямо сказать, сколько ему осталось, отвечает, что пророчествами не занимается.",
        "anchor": "пророчествами",
        "answerId": "potekhin"
      }
    ]
  },
  {
    "id": "chehov_hameleon",
    "author": "А. П. Чехов",
    "title": "Хамелеон",
    "file": "chehov_hameleon.txt",
    "displayName": "Хамелеон.txt",
    "path": "chehov/chehov_hameleon.txt",
    "subdir": "Чехов",
    "characters": [
      {
        "id": "ochumelov",
        "surname": "Очумелов",
        "role": "полицейский надзиратель",
        "acts": true,
        "action": "проводит разбирательство из-за укушенного пальца и несколько раз меняет мнение о собаке",
        "anchor": "цуцык"
      },
      {
        "id": "hryukin",
        "surname": "Хрюкин",
        "role": "золотых дел мастер",
        "acts": true,
        "action": "жалуется на укус собаки и показывает толпе окровавленный палец",
        "anchor": "жандармах"
      },
      {
        "id": "eldyrin",
        "surname": "Елдырин",
        "role": "городовой",
        "acts": true,
        "action": "сопровождает надзирателя и подаёт-снимает с него пальто",
        "anchor": "легавые"
      },
      {
        "id": "prohor",
        "name": "Прохор",
        "role": "генеральский повар",
        "acts": true,
        "action": "отказывается признать собаку своей и уводит её",
        "anchor": "Этаких"
      },
      {
        "id": "zhigalov",
        "surname": "Жигалов",
        "role": "генерал",
        "acts": false
      },
      {
        "id": "vladimir",
        "name": "Владимир",
        "patronymic": "Иваныч",
        "role": "брат генерала",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Я ему покажу Кузькину мать!..",
        "speakerId": "ochumelov",
        "aboutId": "hryukin"
      },
      {
        "quote": "У меня у самого брат в жандармах... ежели хотите знать...",
        "speakerId": "hryukin"
      },
      {
        "quote": "У генерала таких нет. У него всё больше легавые...",
        "speakerId": "eldyrin"
      },
      {
        "quote": "Этаких у нас отродясь не бывало!",
        "speakerId": "prohor"
      }
    ],
    "hooks": [
      {
        "word": "цуцык",
        "rare": true,
        "leadsTo": "ochumelov"
      },
      {
        "word": "конфискованным",
        "rare": true,
        "leadsTo": "eldyrin"
      },
      {
        "word": "жандармах",
        "rare": true,
        "leadsTo": "hryukin"
      },
      {
        "word": "легавые",
        "rare": true,
        "leadsTo": "eldyrin"
      }
    ],
    "relations": [
      {
        "fromId": "prohor",
        "kind": "повар",
        "targetName": "Жигалов",
        "acceptedAnswers": [
          "Жигалова",
          "Жигалов"
        ]
      }
    ],
    "situations": [
      {
        "id": "chehov_hameleon_s1",
        "text": "Городовой следует через базарную площадь позади надзирателя и несёт решето с конфискованным крыжовником.",
        "anchor": "конфискованным",
        "answerId": "eldyrin"
      },
      {
        "id": "chehov_hameleon_s2",
        "text": "Пострадавший ремесленник поднимает вверх окровавленный палец и требует компенсации от хозяина собаки.",
        "anchor": "окровавленный",
        "answerId": "hryukin"
      }
    ]
  },
  {
    "id": "chehov_tolstyi_i_tonkiy",
    "author": "А. П. Чехов",
    "title": "Толстый и тонкий",
    "file": "chehov_tolstyi_i_tonkiy.txt",
    "displayName": "Толстый и тонкий.txt",
    "path": "chehov/chehov_tolstyi_i_tonkiy.txt",
    "subdir": "Чехов",
    "characters": [
      {
        "id": "misha",
        "name": "Миша",
        "role": "тайный советник",
        "acts": true,
        "action": "дослужился до высокого чина и имеет две звезды",
        "anchor": "Геростратом"
      },
      {
        "id": "porfiriy",
        "name": "Порфирий",
        "role": "коллежский асессор, столоначальник",
        "acts": true,
        "action": "делает из дерева портсигары и продаёт по рублю за штуку",
        "anchor": "Эфиальтом"
      },
      {
        "id": "nafanail",
        "name": "Нафанаил",
        "role": "ученик III класса, сын",
        "acts": true,
        "action": "вытягивается во фрунт, шаркает ногой и роняет фуражку",
        "anchor": "Нафанаил"
      },
      {
        "id": "luiza",
        "name": "Луиза",
        "role": "жена, лютеранка",
        "acts": true,
        "action": "даёт уроки музыки, стоит с длинным подбородком за спиной мужа",
        "anchor": "лютеранка"
      }
    ],
    "phrases": [
      {
        "quote": "Ты ли это? Голубчик мой! Сколько зим, сколько лет!",
        "speakerId": "misha",
        "aboutId": "porfiriy"
      },
      {
        "quote": "Я уже до тайного дослужился... Две звезды имею.",
        "speakerId": "misha"
      },
      {
        "quote": "я портсигары приватно из дерева делаю",
        "speakerId": "porfiriy"
      },
      {
        "quote": "Тебя дразнили Геростратом за то, что ты казенную книжку папироской прожег",
        "speakerId": "porfiriy",
        "aboutId": "misha"
      }
    ],
    "hooks": [
      {
        "word": "Геростратом",
        "rare": true,
        "leadsTo": "misha"
      },
      {
        "word": "хересом",
        "rare": true,
        "leadsTo": "misha"
      },
      {
        "word": "Эфиальтом",
        "rare": true,
        "leadsTo": "porfiriy"
      },
      {
        "word": "столоначальником",
        "rare": true,
        "leadsTo": "porfiriy"
      },
      {
        "word": "лютеранка",
        "rare": true,
        "leadsTo": "luiza"
      }
    ],
    "relations": [
      {
        "fromId": "misha",
        "kind": "друг детства",
        "targetName": "Порфирий"
      }
    ],
    "situations": [
      {
        "id": "chehov_tolstyi_i_tonkiy_s1",
        "text": "Встретив школьного товарища на вокзале, чиновник замечает, что от собеседника пахнет кофейной гущей и табаком.",
        "anchor": "гущей",
        "answerId": "porfiriy"
      },
      {
        "id": "chehov_tolstyi_i_tonkiy_s2",
        "text": "Только что пообедавший на вокзале господин, от которого пахло хересом, радостно узнаёт старого гимназического приятеля.",
        "anchor": "хересом",
        "answerId": "misha"
      }
    ]
  },
  {
    "id": "chehov_smert_chinovnika",
    "author": "А. П. Чехов",
    "title": "Смерть чиновника",
    "file": "chehov_smert_chinovnika.txt",
    "displayName": "Смерть чиновника.txt",
    "path": "chehov/chehov_smert_chinovnika.txt",
    "subdir": "Чехов",
    "characters": [
      {
        "id": "chervyakov",
        "name": "Иван",
        "surname": "Червяков",
        "patronymic": "Дмитрич",
        "role": "экзекутор",
        "acts": true,
        "action": "чихнул в театре и потом четыре раза ходит извиняться",
        "anchor": "экзекутор"
      },
      {
        "id": "brizzhalov",
        "surname": "Бризжалов",
        "role": "статский генерал по ведомству путей сообщения",
        "acts": true,
        "action": "вытирает перчаткой лысину и шею, а под конец топает ногами и гонит просителя",
        "anchor": "милостисдарь"
      },
      {
        "id": "zhena",
        "role": "жена чиновника",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Ах, полноте... Я уж забыл, а вы всё о том же!",
        "speakerId": "brizzhalov",
        "aboutId": "chervyakov"
      },
      {
        "quote": "Да вы просто смеетесь, милостисдарь!",
        "speakerId": "brizzhalov",
        "aboutId": "chervyakov"
      },
      {
        "quote": "а смеяться я и не думал. Смею ли я смеяться?",
        "speakerId": "chervyakov"
      }
    ],
    "hooks": [
      {
        "word": "экзекутор",
        "rare": true,
        "leadsTo": "chervyakov"
      },
      {
        "word": "вицмундир",
        "rare": true,
        "leadsTo": "chervyakov"
      },
      {
        "word": "Корневильские",
        "rare": true,
        "leadsTo": "chervyakov"
      },
      {
        "word": "милостисдарь",
        "rare": true,
        "leadsTo": "brizzhalov"
      },
      {
        "word": "фанфароном",
        "rare": true,
        "leadsTo": "brizzhalov"
      }
    ],
    "relations": [],
    "situations": [
      {
        "id": "chehov_smert_chinovnika_s1",
        "text": "Во время спектакля в театре мелкий чиновник глядел в бинокль на Корневильские колокола, пока неожиданно не чихнул.",
        "anchor": "Корневильские",
        "answerId": "chervyakov"
      },
      {
        "id": "chehov_smert_chinovnika_s2",
        "text": "Старичок генерал сидел в первом ряду кресел и вытирал лысину перчаткой после неприятного происшествия.",
        "anchor": "вытирал",
        "answerId": "brizzhalov"
      }
    ]
  },
  {
    "id": "chehov_zloumyshlennik",
    "author": "А. П. Чехов",
    "title": "Злоумышленник",
    "file": "chehov_zloumyshlennik.txt",
    "displayName": "Злоумышленник.txt",
    "path": "chehov/chehov_zloumyshlennik.txt",
    "subdir": "Чехов",
    "characters": [
      {
        "id": "denis",
        "name": "Денис",
        "surname": "Григорьев",
        "role": "мужик, обвиняемый",
        "acts": true,
        "action": "отвинчивал гайку с рельсов, чтобы сделать грузило для рыбной ловли",
        "anchor": "пестрядинной"
      },
      {
        "id": "sledovatel",
        "role": "судебный следователь",
        "acts": false
      },
      {
        "id": "akinfov",
        "name": "Иван",
        "surname": "Акинфов",
        "patronymic": "Семенов",
        "role": "железнодорожный сторож",
        "acts": false
      },
      {
        "id": "mitrofan",
        "name": "Митрофан",
        "surname": "Петров",
        "role": "мужик, делает невода на продажу",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Мы из гаек грузила делаем...",
        "speakerId": "denis"
      },
      {
        "quote": "Лучше гайки и не найтить... И тяжелая, и дыра есть.",
        "speakerId": "denis"
      }
    ],
    "hooks": [
      {
        "word": "пестрядинной",
        "rare": true,
        "leadsTo": "denis"
      },
      {
        "word": "выполозка",
        "rare": true,
        "leadsTo": "denis"
      },
      {
        "word": "Климовские",
        "rare": true,
        "leadsTo": "denis"
      },
      {
        "word": "шилишпер",
        "rare": true,
        "leadsTo": "denis"
      }
    ],
    "relations": [
      {
        "fromId": "denis",
        "kind": "брат",
        "targetName": "Кузьма Григорьев"
      }
    ],
    "situations": [
      {
        "id": "chehov_zloumyshlennik_s1",
        "text": "Крестьянин в грубой рубахе и латаных портах простодушно объясняет на допросе, зачем ему понадобилась железнодорожная деталь.",
        "anchor": "латаных",
        "answerId": "denis"
      }
    ]
  },
  {
    "id": "chehov_loshadinaya_familiya",
    "author": "А. П. Чехов",
    "title": "Лошадиная фамилия",
    "file": "chehov_loshadinaya_familiya.txt",
    "displayName": "Лошадиная фамилия.txt",
    "path": "chehov/chehov_loshadinaya_familiya.txt",
    "subdir": "Чехов",
    "characters": [
      {
        "id": "buldeev",
        "surname": "Булдеев",
        "role": "отставной генерал-майор",
        "acts": true,
        "action": "мучается зубной болью и сперва отказывается рвать зуб",
        "anchor": "Булдеев"
      },
      {
        "id": "ivan_evseich",
        "name": "Иван",
        "patronymic": "Евсеич",
        "role": "приказчик",
        "acts": true,
        "action": "советует лечиться заговором и не может вспомнить фамилию знахаря",
        "anchor": "акцизного"
      },
      {
        "id": "ovsov",
        "name": "Яков",
        "surname": "Овсов",
        "patronymic": "Васильич",
        "role": "акцизный, заговаривает зубы",
        "acts": false
      },
      {
        "id": "doctor",
        "role": "доктор",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Ты вот не веришь в заговоры, а я на себе испытала.",
        "speakerId": "buldeev"
      },
      {
        "quote": "Овсов! Овсов фамилия акцизного!",
        "speakerId": "ivan_evseich"
      },
      {
        "quote": "Не нужно мне теперь твоей лошадиной фамилии!",
        "speakerId": "buldeev",
        "aboutId": "ivan_evseich"
      }
    ],
    "hooks": [
      {
        "word": "акцизный",
        "rare": true,
        "leadsTo": "ivan_evseich"
      },
      {
        "word": "Саратове",
        "rare": true,
        "leadsTo": "ivan_evseich"
      }
    ],
    "relations": [
      {
        "fromId": "ivan_evseich",
        "kind": "приказчик",
        "targetName": "Булдеев"
      }
    ],
    "situations": [
      {
        "id": "chehov_loshadinaya_familiya_s1",
        "text": "Страдая от невыносимой зубной боли, отставной генерал прикладывал к десне табачную копоть и полоскал рот коньяком.",
        "anchor": "прикладывал",
        "answerId": "buldeev"
      }
    ]
  },
  {
    "id": "gansovskiy_dom_s_zolotymi_okoshkami",
    "author": "С. Гансовский",
    "title": "Дом с золотыми окошками",
    "file": "gansovskiy_dom_s_zolotymi_okoshkami.txt",
    "displayName": "Дом с золотыми окошками.txt",
    "path": "gansovskiy/gansovskiy_dom_s_zolotymi_okoshkami.txt",
    "subdir": "Гансовский",
    "characters": [
      {
        "id": "liz",
        "name": "Лиз",
        "surname": "Обельдуайе",
        "role": "танцовщица ночного ресторана",
        "acts": true,
        "action": "исполняет номер с сальто на сцене ресторана, знакомится с загадочными пришельцами в Париже и мстит убийцам соседа",
        "anchor": "перлоновой"
      },
      {
        "id": "valihanov",
        "surname": "Валиханов",
        "role": "постановщик танцев в ресторане",
        "acts": true,
        "action": "ставит танцевальные номера и объявляет со сцены выход артистов",
        "anchor": "яванским"
      },
      {
        "id": "fetyu",
        "surname": "Фетю",
        "role": "консьержка отеля",
        "acts": true,
        "action": "сидит с вязаньем у входа в галантерейную лавку, присматривает за детьми соседа и даёт показания полиции",
        "anchor": "Фетю"
      },
      {
        "id": "serel",
        "surname": "Сэрель",
        "role": "служащий обувной фирмы и бывший боец Сопротивления",
        "acts": true,
        "action": "по ночам раскрашивает с женой открытки ради четверых детей, участвует в антифашистских митингах и погибает от рук заговорщиков",
        "anchor": "клеевой"
      },
      {
        "id": "zhorzh",
        "name": "Жорж",
        "surname": "Арман",
        "role": "знакомый танцовщицы без определённых занятий",
        "acts": true,
        "action": "выманивает деньги у рассказчицы, убивает за плату антифашиста и попадает под суд после гибели сообщника",
        "anchor": "Фронтиньян"
      },
      {
        "id": "dyufur",
        "surname": "Дюфур",
        "role": "молодой богач, связанный с заговорщиками ОАС",
        "acts": true,
        "action": "нанимает исполнителя для политического убийства и погибает от удара кортиком в номере отеля",
        "anchor": "ораном"
      },
      {
        "id": "adam",
        "name": "Адам",
        "role": "ресторанный пианист",
        "acts": true,
        "action": "играет вальс на рояле в зале ночного ресторана",
        "anchor": "остандской"
      },
      {
        "id": "vatier",
        "surname": "Ватьер",
        "role": "вдова коммерсанта, соседка по отелю",
        "acts": true,
        "action": "пересказывает в коридоре отеля городские новости и подтверждает полиции выдуманную ссору",
        "anchor": "Темпль"
      },
      {
        "id": "lovell",
        "name": "Бернард",
        "surname": "Ловелл",
        "role": "английский астроном",
        "acts": false
      },
      {
        "id": "lopuhova",
        "name": "Настя",
        "surname": "Лопухова",
        "role": "знаменитая балерина (урождённая Жаклин Паньоль)",
        "acts": false
      },
      {
        "id": "zhosseran",
        "surname": "Жоссеран",
        "role": "владелица балетной школы",
        "acts": false
      },
      {
        "id": "lanzheven",
        "name": "Поль",
        "surname": "Ланжевен",
        "role": "французский учёный-физик",
        "acts": false
      },
      {
        "id": "argu",
        "surname": "Аргу",
        "role": "полковник, руководящий конспиратором ОАС",
        "acts": false
      },
      {
        "id": "zhena_serelya",
        "role": "жена служащего обувной фирмы",
        "acts": false
      },
      {
        "id": "otec_liz",
        "role": "отец танцовщицы, морской офицер и математик-любитель",
        "acts": false
      },
      {
        "id": "perviy",
        "role": "пришелец из другой цивилизации («Первый»)",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Слушайте, люди, мне уже тридцать пять, и я одна!",
        "speakerId": "liz"
      },
      {
        "quote": "Можете сосчитать в уме, сколько будет корень двадцать пятой степени",
        "speakerId": "liz"
      },
      {
        "quote": "Родина знает, кому из ее сыновей надо помочь.",
        "speakerId": "zhorzh"
      },
      {
        "quote": "это очень важно. Честное слово.",
        "speakerId": "zhorzh"
      },
      {
        "quote": "Слушай, со мной случилось несчастье. Ты поможешь, если надо будет?",
        "speakerId": "zhorzh",
        "aboutId": "liz"
      },
      {
        "quote": "От сердца. Это точно. У меня недостаточность митрального клапана.",
        "speakerId": "zhorzh"
      },
      {
        "quote": "Это недоказуемо. У меня есть алиби.",
        "speakerId": "zhorzh"
      },
      {
        "quote": "Послушай, но ты убил человека, у которого четверо детей.",
        "speakerId": "liz",
        "aboutId": "serel"
      },
      {
        "quote": "В случае чего стучите",
        "speakerId": "vatier",
        "aboutId": "liz"
      },
      {
        "quote": "В чем дело, птичка? У меня не очень много времени.",
        "speakerId": "dyufur",
        "aboutId": "liz"
      },
      {
        "quote": "Вы убили его, а я убью вас.",
        "speakerId": "liz",
        "aboutId": "serel"
      }
    ],
    "hooks": [
      {
        "word": "Перпиньян",
        "rare": true,
        "leadsTo": "valihanov"
      },
      {
        "word": "Куперена",
        "rare": true,
        "leadsTo": "liz"
      },
      {
        "word": "Пуассоньер",
        "rare": true,
        "leadsTo": "fetyu"
      },
      {
        "word": "перлоновой",
        "rare": true,
        "leadsTo": "liz"
      },
      {
        "word": "остандской",
        "rare": true,
        "leadsTo": "liz"
      },
      {
        "word": "Пантэн",
        "rare": true,
        "leadsTo": "liz"
      },
      {
        "word": "ораном",
        "rare": true,
        "leadsTo": "dyufur"
      },
      {
        "word": "Периньер",
        "rare": true,
        "leadsTo": "zhorzh"
      },
      {
        "word": "Лонгшан",
        "rare": true,
        "leadsTo": "liz"
      },
      {
        "word": "Рамбуто",
        "rare": true,
        "leadsTo": "liz"
      },
      {
        "word": "Фронтиньян",
        "rare": true,
        "leadsTo": "zhorzh"
      },
      {
        "word": "оасовцы",
        "rare": true,
        "leadsTo": "valihanov"
      },
      {
        "word": "яванским",
        "rare": true,
        "leadsTo": "valihanov"
      },
      {
        "word": "клеевой",
        "rare": true,
        "leadsTo": "serel"
      },
      {
        "word": "флоксы",
        "rare": true,
        "leadsTo": "liz"
      },
      {
        "word": "лангет",
        "rare": true,
        "leadsTo": "liz"
      },
      {
        "word": "Нефертити",
        "rare": true,
        "leadsTo": "liz"
      },
      {
        "word": "простокваши",
        "rare": true,
        "leadsTo": "liz"
      },
      {
        "word": "митрального",
        "rare": true,
        "leadsTo": "zhorzh"
      },
      {
        "word": "ситроен",
        "rare": true,
        "leadsTo": "zhorzh"
      }
    ],
    "relations": [
      {
        "fromId": "vatier",
        "kind": "соседка по четвёртому этажу отеля",
        "targetName": "Обельдуайе"
      },
      {
        "fromId": "zhorzh",
        "kind": "наёмный убийца служащего",
        "targetName": "Сэрель"
      }
    ],
    "situations": [
      {
        "id": "gansovskiy_dom_s_zolotymi_okoshkami_s1",
        "text": "На сцене ночного ресторана исполнительница в крестьянском костюме поёт старинную мелодию Куперена, после чего под грохот оркестра начинает крутить головокружительные сальто.",
        "anchor": "Куперена",
        "answerId": "liz"
      },
      {
        "id": "gansovskiy_dom_s_zolotymi_okoshkami_s2",
        "text": "Высокая тридцатипятилетняя танцовщица прогуливается по парижским бульварам в роскошной перлоновой шубке, стараясь не замечать насмешливых взглядов прохожих.",
        "anchor": "перлоновой",
        "answerId": "liz"
      },
      {
        "id": "gansovskiy_dom_s_zolotymi_okoshkami_s3",
        "text": "Сев за столик к молчаливому незнакомцу в зале ресторана, героиня заказывает у гарсона вино и кусочек остандской камбалы.",
        "anchor": "остандской",
        "answerId": "liz"
      },
      {
        "id": "gansovskiy_dom_s_zolotymi_okoshkami_s4",
        "text": "Молодой щёголь и заговорщик, чьи родители владеют усадьбой под Ораном, бесцеремонно насмехается над высоким ростом хозяйки гостиничного номера.",
        "anchor": "Ораном",
        "answerId": "dyufur"
      },
      {
        "id": "gansovskiy_dom_s_zolotymi_okoshkami_s5",
        "text": "Трясущийся от страха после ночного преступления гость пьёт чай в номере подруги и неожиданно заявляет, что ему нужно поехать на море в Фронтиньян поправить здоровье.",
        "anchor": "Фронтиньян",
        "answerId": "zhorzh"
      },
      {
        "id": "gansovskiy_dom_s_zolotymi_okoshkami_s6",
        "text": "Чтобы прокормить четверых маленьких детей, скромный служащий обувной фирмы каждую ночь сидит в подвальной квартире и наносит клеевой состав на поздравительные открытки.",
        "anchor": "клеевой",
        "answerId": "serel"
      },
      {
        "id": "gansovskiy_dom_s_zolotymi_okoshkami_s7",
        "text": "Жалуясь хозяйке номера на плохое самочувствие и страх смерти, ночной визитёр со слезами уверяет, что у него недостаточность митрального клапана.",
        "anchor": "митрального",
        "answerId": "zhorzh"
      }
    ]
  },
  {
    "id": "gansovskiy_dostupnoe_iskusstvo",
    "author": "С. Гансовский",
    "title": "Доступное искусство",
    "file": "gansovskiy_dostupnoe_iskusstvo.txt",
    "displayName": "Доступное искусство.txt",
    "path": "gansovskiy/gansovskiy_dostupnoe_iskusstvo.txt",
    "subdir": "Гансовский",
    "characters": [
      {
        "id": "leh",
        "surname": "Лех",
        "role": "гость в особняке богачей",
        "acts": true
      },
      {
        "id": "chison",
        "surname": "Чисон",
        "role": "приятель гостя, троюродный племянник нефтепромышленника",
        "acts": true,
        "action": "осматривает технические диковинки в доме богачей, отказывается от обеда и называет игру девочки из подвала настоящим искусством",
        "anchor": "гомеопатия"
      },
      {
        "id": "ulrih",
        "name": "Ульрих",
        "role": "лакей в особняке",
        "acts": true,
        "action": "принимает шляпы у гостей, усмиряет сточетырёхлетнюю старуху и догоняет ушедших посетителей на автомобиле, чтобы передать подарок",
        "anchor": "лимузина"
      },
      {
        "id": "veda",
        "name": "Веда",
        "surname": "Скрунт",
        "role": "сточетырёхлетняя бабка хозяина дома, владелица заводов",
        "acts": true,
        "action": "переносит серию операций по омоложению, бросается гостю на шею в вестибюле и притворно падает на пол",
        "anchor": "омолодительных"
      },
      {
        "id": "lin",
        "name": "Лин",
        "surname": "Лякомб",
        "role": "хозяйка особняка",
        "acts": true,
        "action": "хвастается перед гостями молекулярной копией картины, стрельбой мужа и сеансом материализации великого композитора",
        "anchor": "Хендрикье"
      },
      {
        "id": "pmois",
        "surname": "Пмоис",
        "role": "представитель фирмы «Доступное искусство»",
        "acts": true,
        "action": "заученно объясняет гостям принцип молекулярного синтеза полотна и руководит работой квадрового материализатора",
        "anchor": "трансструктурного"
      },
      {
        "id": "skrunt",
        "surname": "Скрунт",
        "role": "молчаливый хозяин особняка, муж хозяйки",
        "acts": true,
        "action": "обучается во сне под гипнозом живописи и стрельбе и дважды безуспешно пытается прострелить подброшенную монету",
        "anchor": "БЦ-3"
      },
      {
        "id": "bethoven",
        "surname": "Бетховен",
        "role": "материализованный биологический аналог композитора",
        "acts": true,
        "action": "возникает в квадровом поле у рояля, исполняет «Лунную сонату» и брезгливо бормочет по-немецки в ответ на выкрик хозяйки",
        "anchor": "Аллегретто"
      },
      {
        "id": "zhanena",
        "name": "Жанена",
        "role": "знакомая хозяйки особняка",
        "acts": false
      },
      {
        "id": "kler",
        "name": "Клер",
        "surname": "Бельтайн",
        "role": "светская знакомая, устроившая материализацию Ньютона",
        "acts": false
      },
      {
        "id": "alfred",
        "name": "Альфред",
        "surname": "Викс",
        "role": "знакомый семьи хозяев особняка",
        "acts": false
      },
      {
        "id": "ida",
        "name": "Ида",
        "surname": "Элвич",
        "role": "соперница хозяйки дома, тоже воссоздававшая композитора",
        "acts": false
      },
      {
        "id": "gvichchardi",
        "name": "Джульетта",
        "surname": "Гвиччарди",
        "role": "дама, которой композитор посвятил «Лунную сонату»",
        "acts": false
      },
      {
        "id": "saskiya",
        "name": "Саския",
        "role": "первая жена Рембрандта",
        "acts": false
      },
      {
        "id": "hendrikye",
        "name": "Хендрикье",
        "role": "вторая возлюбленная Рембрандта",
        "acts": false
      },
      {
        "id": "devochka",
        "role": "девочка, разучивающая пьесу на старом рояле в подвале",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Вообще-то с Бетховеном",
        "speakerId": "leh",
        "aboutId": "bethoven"
      },
      {
        "quote": "это из медицины, что-то",
        "speakerId": "chison"
      },
      {
        "quote": "Веда Скрунт, вернитесь, пожалуйста, к себе.",
        "speakerId": "ulrih",
        "aboutId": "veda"
      },
      {
        "quote": "В Амстердаме подлинник, и это тоже",
        "speakerId": "lin"
      },
      {
        "quote": "За десять тысяч он стал",
        "speakerId": "lin",
        "aboutId": "skrunt"
      },
      {
        "quote": "Клер Бельтайн и Ньютон.",
        "speakerId": "lin"
      },
      {
        "quote": "При этом, строго говоря, Бетховен будет Бетховеном",
        "speakerId": "pmois",
        "aboutId": "bethoven"
      },
      {
        "quote": "Сосредоточьте его на \"Лунной\". Опус двадцать седьмой.",
        "speakerId": "pmois",
        "aboutId": "bethoven"
      },
      {
        "quote": "Зато он освобожден от мелочей быта",
        "speakerId": "chison",
        "aboutId": "bethoven"
      },
      {
        "quote": "Черт возьми, я была абсолютно убеждена, что эта служанка",
        "speakerId": "lin"
      },
      {
        "quote": "Лин Лякомб дарит вам картину \"Отречение святого Петра\". Подлинник.",
        "speakerId": "ulrih",
        "aboutId": "lin"
      },
      {
        "quote": "Никакой это не Рембрандт. Все собачья ерунда.",
        "speakerId": "leh"
      }
    ],
    "hooks": [
      {
        "word": "омолодительных",
        "rare": true,
        "leadsTo": "veda"
      },
      {
        "word": "трансструктурного",
        "rare": true,
        "leadsTo": "pmois"
      },
      {
        "word": "Хендрикье",
        "rare": true,
        "leadsTo": "lin"
      },
      {
        "word": "БЦ-3",
        "rare": true,
        "leadsTo": "skrunt"
      },
      {
        "word": "квадрового",
        "rare": true,
        "leadsTo": "pmois"
      },
      {
        "word": "Бельтайнов",
        "rare": true,
        "leadsTo": "lin"
      },
      {
        "word": "биопсихологические",
        "rare": true,
        "leadsTo": "pmois"
      },
      {
        "word": "Гвиччарди",
        "rare": true,
        "leadsTo": "pmois"
      },
      {
        "word": "дематериализацию",
        "rare": true,
        "leadsTo": "pmois"
      },
      {
        "word": "onnerwetter",
        "rare": true,
        "leadsTo": "bethoven"
      },
      {
        "word": "гомеопатия",
        "rare": true,
        "leadsTo": "leh"
      },
      {
        "word": "рододендронами",
        "rare": true,
        "leadsTo": "skrunt"
      },
      {
        "word": "Матисса",
        "rare": true,
        "leadsTo": "lin"
      },
      {
        "word": "Саскии",
        "rare": true,
        "leadsTo": "lin"
      },
      {
        "word": "трехсветный",
        "rare": true,
        "leadsTo": "skrunt"
      },
      {
        "word": "камзоле",
        "rare": true,
        "leadsTo": "bethoven"
      },
      {
        "word": "Аллегретто",
        "rare": true,
        "leadsTo": "bethoven"
      },
      {
        "word": "Фидия",
        "rare": true,
        "leadsTo": "lin"
      },
      {
        "word": "лимузина",
        "rare": true,
        "leadsTo": "ulrih"
      },
      {
        "word": "легато",
        "rare": true,
        "leadsTo": "chison"
      }
    ],
    "relations": [
      {
        "fromId": "veda",
        "kind": "сточетырёхлетняя бабка",
        "targetName": "Скрунт"
      },
      {
        "fromId": "skrunt",
        "kind": "четвёртый муж хозяйки дома",
        "targetName": "Лякомб"
      }
    ],
    "situations": [
      {
        "id": "gansovskiy_dostupnoe_iskusstvo_s1",
        "text": "Сточетырёхлетняя старуха после серии омолодительных операций сохранила девичью фигуру, но выжила из ума и в вестибюле бросается гостю на шею.",
        "anchor": "омолодительных",
        "answerId": "veda"
      },
      {
        "id": "gansovskiy_dostupnoe_iskusstvo_s2",
        "text": "Плечистый сотрудник компании скороговоркой разъясняет гостям, как методом трансструктурного синтеза создаётся второй молекулярный подлинник знаменитого полотна.",
        "anchor": "трансструктурного",
        "answerId": "pmois"
      },
      {
        "id": "gansovskiy_dostupnoe_iskusstvo_s3",
        "text": "Обученный во сне под гипнозом хозяин особняка берёт со стола спортивный пистолет БЦ-3 и дважды безуспешно пытается попасть в подброшенную женой монету.",
        "anchor": "БЦ-3",
        "answerId": "skrunt"
      },
      {
        "id": "gansovskiy_dostupnoe_iskusstvo_s4",
        "text": "Раздосадованная хозяйка дома с возмущением смотрит на картину голландского мастера, узнав, что служанка на холсте списана вовсе не с Саскии и даже не с Хендрикье.",
        "anchor": "Хендрикье",
        "answerId": "lin"
      },
      {
        "id": "gansovskiy_dostupnoe_iskusstvo_s5",
        "text": "Воссозданный в энергетическом поле композитор по ошибке сразу начинает играть вторую часть сонаты — Аллегретто, из-за чего техникам приходится давать ему торможение.",
        "anchor": "Аллегретто",
        "answerId": "bethoven"
      },
      {
        "id": "gansovskiy_dostupnoe_iskusstvo_s6",
        "text": "Догоняя ушедших посетителей на мосту через канал, слуга выбирается из-за руля жёлтого лимузина и вручает одному из друзей свёрток с подаренной картиной.",
        "anchor": "лимузина",
        "answerId": "ulrih"
      },
      {
        "id": "gansovskiy_dostupnoe_iskusstvo_s7",
        "text": "Остановившись с другом у подвального окна, где девочка под руководством матери отрабатывает на разбитом рояле педаль и легато, герой называет эту живую учёбу настоящим искусством.",
        "anchor": "легато",
        "answerId": "chison"
      }
    ]
  },
  {
    "id": "gansovskiy_mechta",
    "author": "С. Гансовский",
    "title": "Мечта",
    "file": "gansovskiy_mechta.txt",
    "displayName": "Мечта.txt",
    "path": "gansovskiy/gansovskiy_mechta.txt",
    "subdir": "Гансовский",
    "characters": [
      {
        "id": "stas",
        "name": "Станислав",
        "role": "варшавский гимназист, впоследствии партизан и советский инженер-строитель (рассказчик на веранде, упоминаемый также как Стась)",
        "acts": true,
        "action": "открывает в себе способность летать усилием воли в довоенной Варшаве, спасается полётом от эсэсовской облавы в гетто, уходит в партизаны и после войны рассказывает эту историю в крымском доме отдыха",
        "anchor": "папье-маше"
      },
      {
        "id": "fridenberg",
        "name": "Иоганн",
        "surname": "Фриденберг",
        "role": "старый учитель географии варшавской гимназии",
        "acts": true,
        "action": "беседует с юным учеником о дальних странах и искусстве, а в годы оккупации в каморке гетто убеждает его сберечь чудесный дар и бежать от расправы",
        "anchor": "коптилку"
      },
      {
        "id": "kristya",
        "name": "Кристина",
        "surname": "Загрудская",
        "role": "семнадцатилетняя варшавская гимназистка, дочь бухгалтера (в тексте также Кристя)",
        "acts": true,
        "action": "знакомится в парке с главным героем, отвечает взаимностью на его признание в любви, а во время оккупации участвует в нападении на гитлеровцев и погибает",
        "anchor": "Ченстохов"
      },
      {
        "id": "biolog",
        "name": "Биолог",
        "role": "персонаж истории",
        "acts": true,
        "action": "ведёт вечерний спор о будущем науки на веранде, защищает реальность человеческой мечты и догадывается, что рассказчик говорил о самом себе",
        "anchor": "Мохоровичича"
      },
      {
        "id": "fizik",
        "name": "Физик",
        "role": "персонаж истории",
        "acts": true,
        "action": "рассуждает о роли теоретической науки в промышленности и признаётся, что на работу его настраивает проза Стендаля",
        "anchor": "онаучиванием"
      },
      {
        "id": "tehnik",
        "name": "Техник",
        "role": "персонаж истории",
        "acts": true,
        "action": "говорит о значении сложного оборудования в современном эксперименте и сравнивает чувство полёта с переживаниями Наташи Ростовой",
        "anchor": "промышленнизация"
      },
      {
        "id": "medik",
        "name": "Медик",
        "role": "врач, бывший начальник военного госпиталя",
        "acts": true,
        "action": "приводит примеры скрытых резервов человеческого организма и предсказывает эпоху очеловеченья науки",
        "anchor": "мигренями"
      },
      {
        "id": "poet",
        "name": "Поэт",
        "role": "персонаж истории",
        "acts": true,
        "action": "напоминает собеседникам об ответственности учёных перед человечеством и называет искусство ветвью познания",
        "anchor": "Бухенвальде"
      },
      {
        "id": "rydz",
        "surname": "Рыдз-Смиглы",
        "role": "польский главнокомандующий в 1939 году",
        "acts": false
      },
      {
        "id": "matushevskiy",
        "name": "Збигнев",
        "surname": "Матушевский",
        "role": "подпольщик, разыскиваемый оккупационными властями Варшавы",
        "acts": false
      },
      {
        "id": "tatyana",
        "name": "Татьяна",
        "role": "фронтовая сестра-санитарка из Ленинграда, ставшая женой главного героя",
        "acts": false
      },
      {
        "id": "otec_stasya",
        "role": "отец гимназиста, старый варшавский нотариус",
        "acts": false
      },
      {
        "id": "molochnica",
        "role": "старая молочница, выходившая заболевшего тифом юношу",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Мы даже не знаем сегодня, что же скрывается",
        "speakerId": "biolog"
      },
      {
        "quote": "Я сказал, не промышленнизация, а индустриализация.",
        "speakerId": "fizik",
        "aboutId": "tehnik"
      },
      {
        "quote": "Нех жие! Да живет Польша!",
        "speakerId": "stas"
      },
      {
        "quote": "А вы знаете, я наполовину еврейка. Мой папа поляк, а мать еврейка.",
        "speakerId": "kristya"
      },
      {
        "quote": "Люди, что вы делаете? Опомнитесь!",
        "speakerId": "stas"
      },
      {
        "quote": "я могу летать. Это удивительно",
        "speakerId": "stas",
        "aboutId": "fridenberg"
      },
      {
        "quote": "Вчера тут в гетто две девушки и трое",
        "speakerId": "fridenberg"
      },
      {
        "quote": "это законная дочь разума, который, в свою очередь, законный сын",
        "speakerId": "biolog"
      },
      {
        "quote": "В частности \"Люсьен Левен\".",
        "speakerId": "fizik"
      },
      {
        "quote": "Простите, мне кажется, вы сами из Варшавы?",
        "speakerId": "biolog",
        "aboutId": "stas"
      }
    ],
    "hooks": [
      {
        "word": "Мохоровичича",
        "rare": true,
        "leadsTo": "biolog"
      },
      {
        "word": "промышленнизация",
        "rare": true,
        "leadsTo": "tehnik"
      },
      {
        "word": "онаучиванием",
        "rare": true,
        "leadsTo": "fizik"
      },
      {
        "word": "Древниц",
        "rare": true,
        "leadsTo": "stas"
      },
      {
        "word": "Свентокшискую",
        "rare": true,
        "leadsTo": "stas"
      },
      {
        "word": "Вежбовую",
        "rare": true,
        "leadsTo": "stas"
      },
      {
        "word": "Уяздовских",
        "rare": true,
        "leadsTo": "stas"
      },
      {
        "word": "Ченстохов",
        "rare": true,
        "leadsTo": "kristya"
      },
      {
        "word": "подхорунжего",
        "rare": true,
        "leadsTo": "stas"
      },
      {
        "word": "Рыдз-Смиглы",
        "rare": true,
        "leadsTo": "stas"
      },
      {
        "word": "Пшегурска",
        "rare": true,
        "leadsTo": "stas"
      },
      {
        "word": "Муранува",
        "rare": true,
        "leadsTo": "stas"
      },
      {
        "word": "Ново-Плиски",
        "rare": true,
        "leadsTo": "stas"
      },
      {
        "word": "гоноша",
        "rare": true,
        "leadsTo": "stas"
      },
      {
        "word": "Бухенвальде",
        "rare": true,
        "leadsTo": "poet"
      },
      {
        "word": "мигренями",
        "rare": true,
        "leadsTo": "medik"
      },
      {
        "word": "очеловеченья",
        "rare": true,
        "leadsTo": "medik"
      },
      {
        "word": "протуберанцев",
        "rare": true,
        "leadsTo": "stas"
      },
      {
        "word": "фа-диез",
        "rare": true,
        "leadsTo": "stas"
      },
      {
        "word": "папье-маше",
        "rare": true,
        "leadsTo": "stas"
      },
      {
        "word": "парабеллум",
        "rare": true,
        "leadsTo": "stas"
      },
      {
        "word": "коптилку",
        "rare": true,
        "leadsTo": "fridenberg"
      },
      {
        "word": "Дюрер",
        "rare": true,
        "leadsTo": "fridenberg"
      },
      {
        "word": "Человековедение",
        "rare": true,
        "leadsTo": "stas"
      }
    ],
    "relations": [
      {
        "fromId": "fridenberg",
        "kind": "старый учитель географии",
        "targetName": "Стась"
      },
      {
        "fromId": "stas",
        "kind": "муж фронтовой сестры-санитарки",
        "targetName": "Татьяной"
      }
    ],
    "situations": [
      {
        "id": "gansovskiy_mechta_s1",
        "text": "Рассуждая на веранде ялтинского дома отдыха о загадках планеты и человека, учёный замечает, что люди ещё не знают, что скрывается в недрах Земли за границей Мохоровичича.",
        "anchor": "Мохоровичича",
        "answerId": "biolog"
      },
      {
        "id": "gansovskiy_mechta_s2",
        "text": "В споре о современном перевороте в науке один из отдыхающих заявляет, что главной чертой исследований стала их промышленнизация, превращающая цех в базу для опытов.",
        "anchor": "промышленнизация",
        "answerId": "tehnik"
      },
      {
        "id": "gansovskiy_mechta_s3",
        "text": "Возвращаясь из гостей, варшавский юноша бесцельно бродит в толпе горожан, сворачивая то на Свентокшискую, то на другие шумные улицы предвоенной столицы.",
        "anchor": "Свентокшискую",
        "answerId": "stas"
      },
      {
        "id": "gansovskiy_mechta_s4",
        "text": "Перед двухнедельным отъездом к тётке в Ченстохов черноволосая дочь бухгалтера выслушивает признание ровесника в любви и прямо берёт его за руку.",
        "anchor": "Ченстохов",
        "answerId": "kristya"
      },
      {
        "id": "gansovskiy_mechta_s5",
        "text": "Впервые поднявшись усилием воли над булыжной мостовой, юноша опускается у витрины парикмахерской, откуда сквозь стекло на него смотрит дамский бюст из папье-маше.",
        "anchor": "папье-маше",
        "answerId": "stas"
      },
      {
        "id": "gansovskiy_mechta_s6",
        "text": "В тесной бывшей кладовке перенаселённой квартиры старый преподаватель географии зажигает коптилку и горячо говорит пришедшему ученику о безграничных способностях человека.",
        "anchor": "коптилку",
        "answerId": "fridenberg"
      },
      {
        "id": "gansovskiy_mechta_s7",
        "text": "Вспоминая годы работы начальником фронтового госпиталя, собеседник отмечает, что раненые солдаты на четыре года словно забыли о язве желудка, гриппе и не страдали мигренями.",
        "anchor": "мигренями",
        "answerId": "medik"
      }
    ]
  },
  {
    "id": "gansovskiy_misha_peryshkin",
    "author": "С. Гансовский",
    "title": "Миша Перышкин и антимир",
    "file": "gansovskiy_misha_peryshkin.txt",
    "displayName": "Миша Перышкин и антимир.txt",
    "path": "gansovskiy/gansovskiy_misha_peryshkin.txt",
    "subdir": "Гансовский",
    "characters": [
      {
        "id": "misha",
        "name": "Миша",
        "surname": "Перышкин",
        "role": "фотокорреспондент газеты",
        "acts": true,
        "action": "печатает ночью снимки на даче в Кратове, вступает в мысленный разговор с представителем иной формы материи, летает в Москву и просит починить соседке крышу",
        "anchor": "антимир"
      },
      {
        "id": "tehminimum",
        "name": "Петр",
        "surname": "Техминимум",
        "patronymic": "Иванович",
        "role": "ответственный секретарь газеты",
        "acts": true,
        "action": "сомневается в надёжности ретушёра и ночью несколько раз врывается в отдел строительства с требованием сократить статью",
        "anchor": "корректорской"
      },
      {
        "id": "petr_petrovich",
        "name": "Петр",
        "patronymic": "Петрович",
        "role": "заведующий отделом строительства в редакции газеты",
        "acts": true,
        "action": "сидит предутренним часом под настольной лампой и вычитывает сырой лист со статьёй об уборке дворов",
        "anchor": "гранок"
      },
      {
        "id": "golos",
        "name": "Голос",
        "role": "бестелесный представитель Антимира («Некто»)",
        "acts": true,
        "action": "общается с фотокорреспондентом с помощью наводимых на мозг токов, исследует дачу радужными пятнами, переносит собеседника в Москву и заменяет сгнившую дранку",
        "anchor": "коллоид"
      },
      {
        "id": "feliks",
        "name": "Феликс",
        "surname": "Противоположный",
        "role": "юный фотолюбитель (в тексте фамилия дана в творительном падеже: Феликсом Противоположным)",
        "acts": false
      },
      {
        "id": "nina",
        "name": "Нина",
        "surname": "Рывина",
        "role": "участница художественной самодеятельности завода «Луч» со снимка",
        "acts": false
      },
      {
        "id": "kolya",
        "name": "Коля",
        "role": "сын фотокорреспондента, учащийся техникума",
        "acts": false
      },
      {
        "id": "koshkin",
        "surname": "Кошкин",
        "role": "недобросовестный ретушёр",
        "acts": false
      },
      {
        "id": "komendant",
        "role": "дачный комендант в Кратове",
        "acts": false
      },
      {
        "id": "zhena_mishi",
        "role": "жена фотокорреспондента",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Куда же это я оттиски задевал?",
        "speakerId": "misha"
      },
      {
        "quote": "Впервые мы это сделали около миллиона лет назад.",
        "speakerId": "golos"
      },
      {
        "quote": "Все ясно. Кошкин",
        "speakerId": "misha"
      },
      {
        "quote": "Если вы не возражаете, мы обследуем ваше жилище. Вы позволите нам?",
        "speakerId": "golos",
        "aboutId": "misha"
      },
      {
        "quote": "Все живое у вас представляет собой коллоидные растворы различной",
        "speakerId": "golos"
      },
      {
        "quote": "Тогда уничтожьте Австралийские Кордильеры. Просто снесите их совсем.",
        "speakerId": "misha"
      },
      {
        "quote": "Это нужно вам лично? Эти горы лично вам мешают?",
        "speakerId": "golos",
        "aboutId": "misha"
      },
      {
        "quote": "Ну, тогда хоть дранку на крыше замените!",
        "speakerId": "misha"
      }
    ],
    "hooks": [
      {
        "word": "Кратовский",
        "rare": true,
        "leadsTo": "misha"
      },
      {
        "word": "Кратово",
        "rare": true,
        "leadsTo": "misha"
      },
      {
        "word": "Техминимум",
        "rare": true,
        "leadsTo": "tehminimum"
      },
      {
        "word": "антимир",
        "rare": true,
        "leadsTo": "golos"
      },
      {
        "word": "коллоид",
        "rare": true,
        "leadsTo": "golos"
      },
      {
        "word": "Серпуховке",
        "rare": true,
        "leadsTo": "misha"
      },
      {
        "word": "микроскопиуме",
        "rare": true,
        "leadsTo": "misha"
      },
      {
        "word": "сельджукских",
        "rare": true,
        "leadsTo": "misha"
      },
      {
        "word": "ионосферу",
        "rare": true,
        "leadsTo": "misha"
      },
      {
        "word": "фотокорреспондент",
        "rare": true,
        "leadsTo": "misha"
      },
      {
        "word": "неореализме",
        "rare": true,
        "leadsTo": "misha"
      },
      {
        "word": "корректорской",
        "rare": true,
        "leadsTo": "tehminimum"
      },
      {
        "word": "закрепитель",
        "rare": true,
        "leadsTo": "misha"
      },
      {
        "word": "дранки",
        "rare": true,
        "leadsTo": "misha"
      },
      {
        "word": "Кордильеры",
        "rare": true,
        "leadsTo": "misha"
      },
      {
        "word": "никелированным",
        "rare": true,
        "leadsTo": "misha"
      },
      {
        "word": "Ермоловского",
        "rare": true,
        "leadsTo": "misha"
      },
      {
        "word": "гранок",
        "rare": true,
        "leadsTo": "petr_petrovich"
      },
      {
        "word": "Мессинский",
        "rare": true,
        "leadsTo": "misha"
      },
      {
        "word": "Левенгук",
        "rare": true,
        "leadsTo": "misha"
      },
      {
        "word": "Антиохии",
        "rare": true,
        "leadsTo": "misha"
      },
      {
        "word": "антивещества",
        "rare": true,
        "leadsTo": "golos"
      }
    ],
    "relations": [
      {
        "fromId": "petr_petrovich",
        "kind": "заведующий отделом строительства, к которому врывается секретарь",
        "targetName": "Техминимум"
      }
    ],
    "situations": [
      {
        "id": "gansovskiy_misha_peryshkin_s1",
        "text": "Скромный газетный работник избегает учёных бесед в редакции и, едва коллеги заводят разговор об итальянском неореализме, тут же делает вид, что ищет пропавшие оттиски.",
        "anchor": "неореализме",
        "answerId": "misha"
      },
      {
        "id": "gansovskiy_misha_peryshkin_s2",
        "text": "Побаиваясь ночного разговора со строгим ответственным секретарём газеты, расстроенный фотограф звонит со станционной почты прямо в помещение корректорской и просит поставить материал из запаса.",
        "anchor": "корректорской",
        "answerId": "tehminimum"
      },
      {
        "id": "gansovskiy_misha_peryshkin_s3",
        "text": "Когда дачник просит ненадолго взять его на другой конец мироздания, неведомый собеседник возражает, что всякое земное существо — это коллоид и при переносе утратит свою структуру.",
        "anchor": "коллоид",
        "answerId": "golos"
      },
      {
        "id": "gansovskiy_misha_peryshkin_s4",
        "text": "Желая принести пользу всему человечеству вместо выгоды для себя одного, растерявшийся фотограф просит иномирных гостей снести Австралийские Кордильеры, задерживающие влажные ветры.",
        "anchor": "Кордильеры",
        "answerId": "misha"
      },
      {
        "id": "gansovskiy_misha_peryshkin_s5",
        "text": "Отказываясь от предложения материализовать для него рояль, герой вспоминает, что инструмент некуда ставить в единственной комнате его семьи на Серпуховке.",
        "anchor": "Серпуховке",
        "answerId": "misha"
      },
      {
        "id": "gansovskiy_misha_peryshkin_s6",
        "text": "Порхая ночью в воздухе напротив четвёртого этажа редакции, фотограф видит сквозь раскрытое окно, как лысеющий заведующий отделом под лампой вычитывает свежий лист гранок.",
        "anchor": "гранок",
        "answerId": "petr_petrovich"
      },
      {
        "id": "gansovskiy_misha_peryshkin_s7",
        "text": "Перед самым окончанием ночного контакта герой вдогонку просит собеседников перекинуть мост через Мессинский пролив, чтобы сберечь силы итальянским труженикам.",
        "anchor": "Мессинский",
        "answerId": "misha"
      }
    ]
  },
  {
    "id": "gansovskiy_vosemnadcatoe_carstvo",
    "author": "С. Гансовский",
    "title": "Восемнадцатое царство",
    "file": "gansovskiy_vosemnadcatoe_carstvo.txt",
    "displayName": "Восемнадцатое царство.txt",
    "path": "gansovskiy/gansovskiy_vosemnadcatoe_carstvo.txt",
    "subdir": "Гансовский",
    "characters": [
      {
        "id": "sergey",
        "name": "Сергей",
        "role": "девятнадцатилетний студент ленинградского библиотечного института (в тексте также Сережа)",
        "acts": true,
        "action": "отправляется верхом в горы Казахстана на поиски научных записей погибшего энтомолога, слушает лекцию о насекомых и спасается вместе с геологом от полчищ муравьёв",
        "anchor": "Сасыкколь"
      },
      {
        "id": "samsonov",
        "name": "Петр",
        "surname": "Самсонов",
        "patronymic": "Иванович",
        "role": "пожилой геолог Геологического управления",
        "acts": true,
        "action": "соглашается сделать трёхсоткилометровый крюк ради студента, выстрелами из револьвера выбивает замок во время нашествия муравьёв, обрывает кабель излучателя и находит тетради учёных",
        "anchor": "Алаколь"
      },
      {
        "id": "muhtar",
        "name": "Мухтар",
        "surname": "Оспанов",
        "role": "старый проводник, бывший бай и главарь банды",
        "acts": true,
        "action": "удерживает больного лаборанта в горной долине, выдаёт себя перед суеверными стариками за святого и погибает ночью во время схватки в доме",
        "anchor": "Хазрет"
      },
      {
        "id": "lepp",
        "name": "Федор",
        "surname": "Лепп",
        "patronymic": "Францевич",
        "role": "бывший лаборант киевского института энтомологии",
        "acts": true,
        "action": "ценой рассудка сохраняет от гестаповцев научные архивы, демонстрирует в горах управление тучами комаров через излучатель и погибает в ночной борьбе со своим притеснителем",
        "anchor": "евгенола"
      },
      {
        "id": "mariya_vasilyevna",
        "name": "Марии",
        "patronymic": "Васильевны",
        "role": "дальняя родственница студента из Киева, вдова погибшего учёного-энтомолога (в тексте имя и отчество даны в родительном падеже: от Марии Васильевны)",
        "acts": false
      },
      {
        "id": "entomolog",
        "role": "киевский учёный-энтомолог, погибший на фронте в 1941 году",
        "acts": false
      },
      {
        "id": "instruktor",
        "role": "молодой инструктор райкома партии, встреченный в степи",
        "acts": false
      },
      {
        "id": "tabunshchik",
        "role": "молодой табунщик в лисьей шапке",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Где нет ничего, кроме мозга, не может быть и мозга.",
        "speakerId": "samsonov"
      },
      {
        "quote": "Табунщик обвинял Мухтара, что из-за него насекомые",
        "speakerId": "samsonov",
        "aboutId": "muhtar"
      },
      {
        "quote": "ответил проводник.",
        "speakerId": "muhtar"
      },
      {
        "quote": "Млекопитающие могут питаться лишь растениями и животными, а термиты",
        "speakerId": "lepp"
      },
      {
        "quote": "Животноводство будущего",
        "speakerId": "lepp"
      },
      {
        "quote": "Товарищ Оспанов, включите!",
        "speakerId": "lepp",
        "aboutId": "muhtar"
      },
      {
        "quote": "Anapheles hyrcanus, отряд двукрылых, подкласс крылатых насекомых.",
        "speakerId": "lepp"
      },
      {
        "quote": "Выходит, ту дорогу, кусок дороги, термиты",
        "speakerId": "sergey"
      },
      {
        "quote": "До Рентгена-то никто",
        "speakerId": "samsonov"
      },
      {
        "quote": "Гестаповцы его разыскали, требовали, чтоб он работал",
        "speakerId": "samsonov",
        "aboutId": "lepp"
      }
    ],
    "hooks": [
      {
        "word": "Ой-Шу",
        "rare": true,
        "leadsTo": "lepp"
      },
      {
        "word": "Алаколь",
        "rare": true,
        "leadsTo": "samsonov"
      },
      {
        "word": "Сасыкколь",
        "rare": true,
        "leadsTo": "sergey"
      },
      {
        "word": "Джунгарского",
        "rare": true,
        "leadsTo": "samsonov"
      },
      {
        "word": "Алатау",
        "rare": true,
        "leadsTo": "samsonov"
      },
      {
        "word": "Хазрет",
        "rare": true,
        "leadsTo": "muhtar"
      },
      {
        "word": "бешбармак",
        "rare": true,
        "leadsTo": "lepp"
      },
      {
        "word": "сюрпой",
        "rare": true,
        "leadsTo": "lepp"
      },
      {
        "word": "налогу",
        "rare": true,
        "leadsTo": "samsonov"
      },
      {
        "word": "евгенола",
        "rare": true,
        "leadsTo": "lepp"
      },
      {
        "word": "Лазиус",
        "rare": true,
        "leadsTo": "lepp"
      },
      {
        "word": "Anapheles",
        "rare": true,
        "leadsTo": "lepp"
      },
      {
        "word": "hyrcanus",
        "rare": true,
        "leadsTo": "lepp"
      },
      {
        "word": "Кавголове",
        "rare": true,
        "leadsTo": "sergey"
      },
      {
        "word": "Аягуз",
        "rare": true,
        "leadsTo": "samsonov"
      },
      {
        "word": "ученого-энтомолога",
        "rare": true,
        "leadsTo": "sergey"
      },
      {
        "word": "аллюр",
        "rare": true,
        "leadsTo": "sergey"
      },
      {
        "word": "семафору",
        "rare": true,
        "leadsTo": "sergey"
      },
      {
        "word": "Жужелицы",
        "rare": true,
        "leadsTo": "sergey"
      },
      {
        "word": "сырте",
        "rare": true,
        "leadsTo": "samsonov"
      },
      {
        "word": "потники",
        "rare": true,
        "leadsTo": "sergey"
      },
      {
        "word": "членистоногие",
        "rare": true,
        "leadsTo": "lepp"
      },
      {
        "word": "мезозой",
        "rare": true,
        "leadsTo": "lepp"
      },
      {
        "word": "припой",
        "rare": true,
        "leadsTo": "lepp"
      },
      {
        "word": "сверхорганизмы",
        "rare": true,
        "leadsTo": "lepp"
      },
      {
        "word": "реостата",
        "rare": true,
        "leadsTo": "lepp"
      },
      {
        "word": "рентгеновы",
        "rare": true,
        "leadsTo": "samsonov"
      },
      {
        "word": "геодезист",
        "rare": true,
        "leadsTo": "samsonov"
      }
    ],
    "relations": [
      {
        "fromId": "lepp",
        "kind": "бывший лаборант погибшего мужа",
        "targetName": "Васильевны"
      },
      {
        "fromId": "muhtar",
        "kind": "проводник, удерживающий в горах лаборанта",
        "targetName": "Лепп"
      }
    ],
    "situations": [
      {
        "id": "gansovskiy_vosemnadcatoe_carstvo_s1",
        "text": "Соглашаясь помочь ленинградскому студенту без долгих формальностей, пожилой геолог обещает довезти его верхом в горы, а затем проехать через озеро Алаколь к железной дороге.",
        "anchor": "Алаколь",
        "answerId": "samsonov"
      },
      {
        "id": "gansovskiy_vosemnadcatoe_carstvo_s2",
        "text": "Увидев возле грубо вытесанного каменного столба кучки монет и отрез ткани, угрюмый проводник-казах коротко поясняет спутникам, что все эти подношения забирает Хазрет.",
        "anchor": "Хазрет",
        "answerId": "muhtar"
      },
      {
        "id": "gansovskiy_vosemnadcatoe_carstvo_s3",
        "text": "Избегая расспросов о довоенных киевских тетрадях, бледный хозяин глинобитного дома усаживает гостей за стол и угощает их сытным обедом с наваристой сюрпой, приправленной специями.",
        "anchor": "сюрпой",
        "answerId": "lepp"
      },
      {
        "id": "gansovskiy_vosemnadcatoe_carstvo_s4",
        "text": "Увлечённо читая гостям лекцию о невероятной живучести и всеядности насекомых, бывший лаборант упоминает, что фруктовые мухи питаются производными евгенола.",
        "anchor": "евгенола",
        "answerId": "lepp"
      },
      {
        "id": "gansovskiy_vosemnadcatoe_carstvo_s5",
        "text": "Глядя, как тучи гудящих комаров по сигналу прибора набиваются в стеклянный куб, юный ленинградец вспоминает летние вечера в Кавголове, когда невозможно отмахнуться от мошкары.",
        "anchor": "Кавголове",
        "answerId": "sergey"
      },
      {
        "id": "gansovskiy_vosemnadcatoe_carstvo_s6",
        "text": "Провожая юношу верхом двадцать километров до автомобильной трассы на Аягуз, геолог рассказывает о прочитанном дневнике и о том, что лаборант не выдал врагам архивы под пытками.",
        "anchor": "Аягуз",
        "answerId": "samsonov"
      }
    ]
  },
  {
    "id": "saymak_grot_oleney",
    "author": "К. Саймак",
    "title": "Грот танцующих оленей",
    "file": "saymak_grot_oleney.txt",
    "displayName": "Грот танцующих оленей.txt",
    "path": "saymak/saymak_grot_oleney.txt",
    "subdir": "Саймак",
    "characters": [
      {
        "id": "bojd",
        "name": "Том",
        "surname": "Бойд",
        "role": "американский археолог, руководитель раскопок в Пиренеях",
        "acts": true,
        "action": "обнаруживает за трещинами в пещере потайной грот с шутливыми доисторическими рисунками, сверяет двадцатидвухтысячелетние отпечатки пальцев на костяной палитре с отпечатками своего помощника и обещает сохранить его тайну",
        "anchor": "Гаварни"
      },
      {
        "id": "lui",
        "name": "Луи",
        "role": "баск, рабочий и сторож археологической экспедиции, бессмертный кроманьонец",
        "acts": true
      },
      {
        "id": "roberts",
        "name": "Джон",
        "surname": "Робертс",
        "role": "вашингтонский друг археолога",
        "acts": true,
        "action": "организует в Вашингтоне секретную дактилоскопическую экспертизу и радиоуглеродный анализ возраста краски с древней палитры и оставляет находки у себя на хранении",
        "anchor": "Смитсоновского"
      },
      {
        "id": "karl_velikiy",
        "name": "Карла",
        "role": "король франков Карл Великий, чей арьергард погиб в 778 году (в тексте имя встречается в косвенных падежах: Карла Великого, Карлу Великому)",
        "acts": false
      },
      {
        "id": "attila",
        "name": "Аттилы",
        "role": "предводитель гуннов (в тексте имя в родительном падеже: завоеваниях Аттилы)",
        "acts": false
      },
      {
        "id": "pastuh",
        "role": "пастух, случайно открывший вход в пещеру во время поисков овцы",
        "acts": false
      },
      {
        "id": "kontrabandist",
        "role": "парижский знакомый археолога, занимающийся контрабандной переправкой вещей в Америку",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Я на два дня ездил в Ронсесвальес",
        "speakerId": "bojd"
      },
      {
        "quote": "Часовня Карла Великого стоит в развалинах, но мне говорили",
        "speakerId": "bojd"
      },
      {
        "quote": "Словно диснеевские мультфильмы каменного века...",
        "speakerId": "bojd"
      },
      {
        "quote": "Двадцать две тысячи.",
        "speakerId": "roberts"
      },
      {
        "quote": "Никто не осмелится хранить и выставлять эти вещи.",
        "speakerId": "roberts"
      },
      {
        "quote": "Я когда-то слышал, что баски",
        "speakerId": "roberts"
      },
      {
        "quote": "Ладно, кроманьонец",
        "speakerId": "bojd",
        "aboutId": "lui"
      },
      {
        "quote": "Слышал! Черт побери, я был там в тот самый день, 15 августа 778",
        "speakerId": "lui"
      },
      {
        "quote": "Афины мне почему-то никогда не нравились",
        "speakerId": "lui"
      },
      {
        "quote": "Мне постоянно кажется, что пора уходить",
        "speakerId": "lui"
      }
    ],
    "hooks": [
      {
        "word": "Гаварни",
        "rare": true,
        "leadsTo": "bojd"
      },
      {
        "word": "Ронсесвальес",
        "rare": true,
        "leadsTo": "bojd"
      },
      {
        "word": "гасконцы",
        "rare": true,
        "leadsTo": "lui"
      },
      {
        "word": "Смитсоновского",
        "rare": true,
        "leadsTo": "roberts"
      },
      {
        "word": "кроманьонцев",
        "rare": true,
        "leadsTo": "lui"
      },
      {
        "word": "кроманьонец",
        "rare": true,
        "leadsTo": "lui"
      },
      {
        "word": "Ронсесвальесе",
        "rare": true,
        "leadsTo": "lui"
      },
      {
        "word": "Ронсесвальеса",
        "rare": true,
        "leadsTo": "lui"
      },
      {
        "word": "куполообразную",
        "rare": true,
        "leadsTo": "bojd"
      },
      {
        "word": "диснеевские",
        "rare": true,
        "leadsTo": "bojd"
      },
      {
        "word": "символизма",
        "rare": true,
        "leadsTo": "bojd"
      },
      {
        "word": "нерастертые",
        "rare": true,
        "leadsTo": "bojd"
      },
      {
        "word": "мундштука",
        "rare": true,
        "leadsTo": "lui"
      },
      {
        "word": "штормовку",
        "rare": true,
        "leadsTo": "bojd"
      },
      {
        "word": "Пиренеи",
        "rare": true,
        "leadsTo": "bojd"
      },
      {
        "word": "фальсификации",
        "rare": true,
        "leadsTo": "bojd"
      },
      {
        "word": "Спарте",
        "rare": true,
        "leadsTo": "lui"
      },
      {
        "word": "галечника",
        "rare": true,
        "leadsTo": "lui"
      }
    ],
    "relations": [
      {
        "fromId": "lui",
        "kind": "многолетний рабочий и сторож на раскопках археолога",
        "targetName": "Бойда"
      }
    ],
    "situations": [
      {
        "id": "saymak_grot_oleney_s1",
        "text": "Поднимаясь с фонарём и молотком к пещере близ местечка Гаварни, руководитель экспедиции прислушивается к простым звукам костяной дудочки своего рабочего.",
        "anchor": "Гаварни",
        "answerId": "bojd"
      },
      {
        "id": "saymak_grot_oleney_s2",
        "text": "Сидя на травянистой террасе у палатки, археолог рассказывает помощнику, как накануне съездил на два дня в Ронсесвальес взглянуть на развалины старинной часовни.",
        "anchor": "Ронсесвальес",
        "answerId": "bojd"
      },
      {
        "id": "saymak_grot_oleney_s3",
        "text": "Подтянувшись через отверстие в потолке узкого лаза, учёный освещает стены куполообразного грота и замирает перед забавными рисунками зверей, похожими на диснеевские мультфильмы.",
        "anchor": "диснеевские",
        "answerId": "bojd"
      },
      {
        "id": "saymak_grot_oleney_s4",
        "text": "Встретившись с археологом в осеннем вашингтонском парке, его товарищ подтверждает совпадение отпечатков, но уверяет, что сотрудники Смитсоновского института не рискнут принять вывезенные тайком находки.",
        "anchor": "Смитсоновского",
        "answerId": "roberts"
      },
      {
        "id": "saymak_grot_oleney_s5",
        "text": "Дослушав рассказ о загадочном помощнике-баске с молодым лицом и древними глазами, собеседник предполагает, что этот человек — доживший до наших дней настоящий кроманьонец.",
        "anchor": "кроманьонец",
        "answerId": "roberts"
      },
      {
        "id": "saymak_grot_oleney_s6",
        "text": "Вспоминая давнюю битву в горном ущелье, бессмертный рассказчик с презрением говорит, что напавшие на рыцарей гасконцы на деле были шайкой грабителей, охотившихся за богатым обозом.",
        "anchor": "гасконцы",
        "answerId": "lui"
      },
      {
        "id": "saymak_grot_oleney_s7",
        "text": "Прощаясь с учёным у палатки, древний художник протягивает ему план каньона и поясняет, что смытые ливнем телеги с сокровищами застряли на повороте под толстым слоем галечника.",
        "anchor": "галечника",
        "answerId": "lui"
      }
    ]
  },
  {
    "id": "saymak_van_gog_kosmosa",
    "author": "К. Саймак",
    "title": "Ван Гог космоса",
    "file": "saymak_van_gog_kosmosa.txt",
    "displayName": "Ван Гог космоса.txt",
    "path": "saymak/saymak_van_gog_kosmosa.txt",
    "subdir": "Саймак",
    "characters": [
      {
        "id": "letrop",
        "name": "Энсон",
        "surname": "Лэтроп",
        "role": "бывший учёный-футуролог с Земли, биограф художника",
        "acts": true,
        "action": "перемещается на безымянную окраинную планету по следам великого пейзажиста, осматривает в освещённой гнилушками землянке его незаконченное полотно и находит распятие в мешке с пустыми тюбиками",
        "anchor": "полтирования"
      },
      {
        "id": "klej",
        "name": "Рибен",
        "surname": "Клэй",
        "role": "гениальный космический художник-пейзажист, прозванный «Ван Гогом Космоса»",
        "acts": true,
        "action": "скитается от звезды к звезде в поисках горнего света и истины, создаёт на убогой планете свою последнюю картину и завещает приютившим его туземцам распять себя на холме за деревней",
        "anchor": "кистикраски"
      },
      {
        "id": "van_gog",
        "name": "Ван",
        "surname": "Гогом",
        "role": "земной живописец, чьим именем прозвали космического пейзажиста (в заглавии — Ван Гог, в тексте — Ван Гогом)",
        "acts": false
      },
      {
        "id": "staryj_gnom",
        "role": "седой старый гном, хранящий в своей норе последнюю картину и вещи художника",
        "acts": false
      },
      {
        "id": "gnomy",
        "role": "четверо гномов-земледельцев, вернувшихся вечером с поля",
        "acts": false
      },
      {
        "id": "prepodavatel",
        "role": "земной преподаватель курса сравнительного анализа древних религий",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Я был ученым-футурологом. С помощью логики на основе фактического",
        "speakerId": "letrop"
      },
      {
        "quote": "Я не собираюсь здесь умирать",
        "speakerId": "letrop"
      },
      {
        "quote": "Клэй когда-нибудь говорил вам, где он побывал перед тем",
        "speakerId": "letrop",
        "aboutId": "klej"
      }
    ],
    "hooks": [
      {
        "word": "полтирование",
        "rare": true,
        "leadsTo": "letrop"
      },
      {
        "word": "полтирования",
        "rare": true,
        "leadsTo": "letrop"
      },
      {
        "word": "десятимиллионной",
        "rare": true,
        "leadsTo": "letrop"
      },
      {
        "word": "гномоподобных",
        "rare": true,
        "leadsTo": "letrop"
      },
      {
        "word": "кистикраски",
        "rare": true,
        "leadsTo": "klej"
      },
      {
        "word": "К_и_с_т_и_к_р_а_с_к_и",
        "rare": true,
        "leadsTo": "klej"
      },
      {
        "word": "ученым-футурологом",
        "rare": true,
        "leadsTo": "letrop"
      },
      {
        "word": "полтергейст",
        "rare": true,
        "leadsTo": "letrop"
      },
      {
        "word": "левитацией",
        "rare": true,
        "leadsTo": "letrop"
      },
      {
        "word": "парапсихологическими",
        "rare": true,
        "leadsTo": "letrop"
      },
      {
        "word": "Фосфоресцирующее",
        "rare": true,
        "leadsTo": "letrop"
      },
      {
        "word": "гнилушками",
        "rare": true,
        "leadsTo": "letrop"
      },
      {
        "word": "ипостасях",
        "rare": true,
        "leadsTo": "klej"
      },
      {
        "word": "Монография",
        "rare": true,
        "leadsTo": "letrop"
      },
      {
        "word": "торфянистая",
        "rare": true,
        "leadsTo": "letrop"
      },
      {
        "word": "мистицизме",
        "rare": true,
        "leadsTo": "letrop"
      },
      {
        "word": "фетишу",
        "rare": true,
        "leadsTo": "letrop"
      },
      {
        "word": "экспонировались",
        "rare": true,
        "leadsTo": "klej"
      },
      {
        "word": "искусствоведы",
        "rare": true,
        "leadsTo": "klej"
      }
    ],
    "relations": [
      {
        "fromId": "letrop",
        "kind": "биограф, потративший двадцать земных лет на поиски следов художника",
        "targetName": "Клэя"
      }
    ],
    "situations": [
      {
        "id": "saymak_van_gog_kosmosa_s1",
        "text": "Заплатив целое состояние за точнейший расчёт координат своего полтирования, исследователь в полдень материализуется в двенадцати футах над унылой равниной далёкой планеты.",
        "anchor": "полтирования",
        "answerId": "letrop"
      },
      {
        "id": "saymak_van_gog_kosmosa_s2",
        "text": "Старый седой туземец вспоминает жившего в их деревне безобидного чужака и рассказывает гостю, как тот делал непонятные полоски вещами под названием кистикраски.",
        "anchor": "кистикраски",
        "answerId": "klej"
      },
      {
        "id": "saymak_van_gog_kosmosa_s3",
        "text": "Спустившись по узкому лазу в земляную комнату, едва освещённую разложенными по глиняным мискам гнилушками, земной гость поражается сиянию неоконченного полотна у стены.",
        "anchor": "гнилушками",
        "answerId": "letrop"
      },
      {
        "id": "saymak_van_gog_kosmosa_s4",
        "text": "Желая объяснить любознательному аборигену смысл своих записей о художнике, путешественник достаёт из рюкзака блокнот и выводит карандашом признание, что прежде работал ученым-футурологом.",
        "anchor": "ученым-футурологом",
        "answerId": "letrop"
      },
      {
        "id": "saymak_van_gog_kosmosa_s5",
        "text": "При жизни неуловимый мастер никогда не оставлял себе готовые работы, продавая или бросая их, а эти дивные пейзажи затем с почётом экспонировались в галереях множества миров.",
        "anchor": "экспонировались",
        "answerId": "klej"
      },
      {
        "id": "saymak_van_gog_kosmosa_s6",
        "text": "Осмотрев вынутое из заветного мешка вместе со сплющенными тюбиками маленькое распятие, гость с содроганием догадывается, какую именно последнюю почесть низкорослые жители оказали усопшему живописцу.",
        "anchor": "сплющенными",
        "answerId": "klej"
      },
      {
        "id": "saymak_van_gog_kosmosa_s7",
        "text": "Размышляя о природе знания и суеверий, земной учёный вспоминает, как некогда человечество очистило от насмешек загадочный полтергейст и открыло способ мгновенных межзвёздных перемещений.",
        "anchor": "полтергейст",
        "answerId": "letrop"
      }
    ]
  },
  {
    "id": "saymak_vedro_almazov",
    "author": "К. Саймак",
    "title": "Ведро алмазов",
    "file": "saymak_vedro_almazov.txt",
    "displayName": "Ведро алмазов.txt",
    "path": "saymak/saymak_vedro_almazov.txt",
    "subdir": "Саймак",
    "characters": [
      {
        "id": "dzhordzh",
        "name": "Джордж",
        "surname": "Уэтмор",
        "role": "владелец городской свалки, дядюшка жены рассказчика",
        "acts": true,
        "action": "во время просмотра бейсбольного матча под пиво переносится во времени на свалку далёкого будущего, приносит оттуда ведро алмазов с картиной и пригоняет летающую машину без колёс вместе с проповедником",
        "anchor": "каталажку"
      },
      {
        "id": "dzhon",
        "name": "Джон",
        "surname": "Пейдж",
        "role": "адвокат в городке Уиллоу-Гроув, рассказчик истории",
        "acts": true,
        "action": "вызволяет непутёвого родственника жены из полиции, вызывает на самолёте искусствоведа для оценки полотна и в финале караулит с полковником новый прыжок во времени у телевизора",
        "anchor": "Элм-стрит"
      },
      {
        "id": "chet",
        "name": "Чет",
        "surname": "Бэрнсайд",
        "role": "шериф города Уиллоу-Гроув",
        "acts": true,
        "action": "запирает задержанного старика в камере, составляет опись диковинных находок, поддаётся внушению пришельца и опрометчиво складывает алмазы с картиной в угнанную затем машину",
        "anchor": "Уиллоу-Гроув"
      },
      {
        "id": "charli",
        "name": "Чарли",
        "surname": "Нивинс",
        "role": "прокурор штата в Уиллоу-Гроув",
        "acts": true,
        "action": "обвиняет адвоката в исчезновении арестованного из запертой камеры и устраивает в своём кабинете совещание с виски после появления странного пассажира",
        "anchor": "крючкотворов-законников"
      },
      {
        "id": "reynolds",
        "name": "Шелдон",
        "surname": "Рейнольдс",
        "role": "полковник военно-воздушных сил",
        "acts": true,
        "action": "прибывает в городок в надежде заполучить технологии с «летающей тарелки», выдвигает гипотезу о проповеднике из отвергнувшего технику будущего и в конце приносит дюжину бутылок пива для нового опыта",
        "anchor": "стенографический"
      },
      {
        "id": "kelvin",
        "name": "Кэлвин",
        "surname": "Росс",
        "role": "эксперт из Института искусств в Миннеаполисе, старый друг адвоката (в тексте также Кэл)",
        "acts": true,
        "action": "прилетает на нанятом самолёте осмотреть картину в полицейском участке, опознаёт в ней подлинник Тулуз-Лотрека и созванивается с Национальной галереей",
        "anchor": "Миннеаполисе"
      },
      {
        "id": "stivens",
        "name": "Эймос",
        "surname": "Стивенс",
        "role": "местный банкир из Уиллоу-Гроув",
        "acts": true,
        "action": "врывается без спроса в кабинет адвоката и горячо уверяет, что найденное у старика полотно принадлежит кисти Рембрандта",
        "anchor": "Чикаго"
      },
      {
        "id": "doroti",
        "name": "Дороти",
        "surname": "Инглез",
        "role": "суровая секретарша адвоката, старая дева",
        "acts": true,
        "action": "осуждает шефа за траты на непутёвого родственника, посещает летние слёты сектантов, а под влиянием проповедника тащит на площадь к памятнику хозяйские юридические книги",
        "anchor": "юриспруденции"
      },
      {
        "id": "elvin",
        "name": "Элвин",
        "surname": "Сондерс",
        "role": "дежурный полицейский в Уиллоу-Гроув",
        "acts": true,
        "action": "задерживает в три часа ночи промокшего старика с ведром алмазов и доставляет его в полицейский участок",
        "anchor": "Сондерс"
      },
      {
        "id": "elsi",
        "name": "Элси",
        "role": "жена адвоката Джона Пейджа, племянница Джорджа",
        "acts": true,
        "action": "просыпается от ночного звонка из участка и на рассвете обсуждает с мужем на кухне очередную выходку своего дядюшки",
        "anchor": "Элси"
      },
      {
        "id": "ken",
        "name": "Кен",
        "surname": "Уэзерби",
        "role": "старый житель городка",
        "acts": true,
        "action": "поддавшись проповеди пришельца, относит и водружает на общую кучу у памятника купленный на сэкономленные центы портативный телевизор",
        "anchor": "сушилку"
      },
      {
        "id": "stiv",
        "name": "Стив",
        "surname": "О'Доннелл",
        "role": "сержант полиции, позвонивший ночью шерифу",
        "acts": false
      },
      {
        "id": "mirta",
        "name": "Мирта",
        "role": "жена дядюшки Джорджа («тетушка Мирта»), уехавшая к родственникам",
        "acts": false
      },
      {
        "id": "garri_dzhonson",
        "name": "Гарри",
        "surname": "Джонсон",
        "role": "местный ювелир, подтвердивший подлинность и небывалую чистоту алмазов",
        "acts": false
      },
      {
        "id": "mentl",
        "surname": "Мэнтл",
        "role": "знаменитый бейсболист команды «Янки» (в тексте один раз также Мантл)",
        "acts": false
      },
      {
        "id": "virdzhil",
        "name": "Вирджил",
        "surname": "Томпсон",
        "role": "городской ловец бродячих собак",
        "acts": false
      },
      {
        "id": "benson",
        "surname": "Бенсона",
        "role": "местный судья (в тексте фамилия дана в родительном падеже: судью Бенсона)",
        "acts": false
      },
      {
        "id": "tuluz_lotrek",
        "surname": "Тулуз-Лотрека",
        "role": "французский художник, автор картины «Кадриль в Мулен-Руж» (в тексте в родительном падеже)",
        "acts": false
      },
      {
        "id": "neznakomec",
        "role": "белолицый проповедник из будущего в чёрном балахоне",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Вы еще пожалеете, когда я выйду на свободу и подам на всех вас в суд",
        "speakerId": "dzhordzh"
      },
      {
        "quote": "Даже если это алмазы, при чем здесь арест?",
        "speakerId": "dzhon",
        "aboutId": "chet"
      },
      {
        "quote": "предупредил шериф.",
        "speakerId": "chet",
        "aboutId": "dzhon"
      },
      {
        "quote": "В таком случае составьте заверенную опись всех вещей, которые",
        "speakerId": "dzhon",
        "aboutId": "chet"
      },
      {
        "quote": "Единственное, что от него осталось, это четыре пустые",
        "speakerId": "charli",
        "aboutId": "dzhordzh"
      },
      {
        "quote": "Тогда почему ты не сказал ему, что это Рембрандт?",
        "speakerId": "stivens",
        "aboutId": "dzhon"
      },
      {
        "quote": "Если только мне не изменяет зрение и я вдруг не позабыл все",
        "speakerId": "kelvin"
      },
      {
        "quote": "Прокурор заявил, что в суде",
        "speakerId": "reynolds",
        "aboutId": "charli"
      },
      {
        "quote": "Незнакомец, видимо, как раз и был евангелистским проповедником",
        "speakerId": "reynolds"
      }
    ],
    "hooks": [
      {
        "word": "Элм-стрит",
        "rare": true,
        "leadsTo": "dzhordzh"
      },
      {
        "word": "Бэрнсайду",
        "rare": true,
        "leadsTo": "chet"
      },
      {
        "word": "Уиллоу-Гроув",
        "rare": true,
        "leadsTo": "chet"
      },
      {
        "word": "крючкотворов-законников",
        "rare": true,
        "leadsTo": "charli"
      },
      {
        "word": "Миннеаполисе",
        "rare": true,
        "leadsTo": "kelvin"
      },
      {
        "word": "Тулуз-Лотрека",
        "rare": true,
        "leadsTo": "kelvin"
      },
      {
        "word": "Мулен-Руж",
        "rare": true,
        "leadsTo": "kelvin"
      },
      {
        "word": "Уэзерби",
        "rare": true,
        "leadsTo": "ken"
      },
      {
        "word": "каталажку",
        "rare": true,
        "leadsTo": "dzhordzh"
      },
      {
        "word": "Чикаго",
        "rare": true,
        "leadsTo": "stivens"
      },
      {
        "word": "стоппера",
        "rare": true,
        "leadsTo": "dzhordzh"
      },
      {
        "word": "бейсбол",
        "rare": true,
        "leadsTo": "dzhordzh"
      },
      {
        "word": "сумасбродством",
        "rare": true,
        "leadsTo": "dzhon"
      },
      {
        "word": "перебарщивать",
        "rare": true,
        "leadsTo": "dzhon"
      },
      {
        "word": "иволги",
        "rare": true,
        "leadsTo": "dzhordzh"
      },
      {
        "word": "пупырышках",
        "rare": true,
        "leadsTo": "dzhordzh"
      },
      {
        "word": "электробритвы",
        "rare": true,
        "leadsTo": "dzhon"
      },
      {
        "word": "сушилку",
        "rare": true,
        "leadsTo": "ken"
      },
      {
        "word": "юриспруденции",
        "rare": true,
        "leadsTo": "doroti"
      },
      {
        "word": "стенографический",
        "rare": true,
        "leadsTo": "reynolds"
      },
      {
        "word": "евангелистским",
        "rare": true,
        "leadsTo": "reynolds"
      }
    ],
    "relations": [
      {
        "fromId": "doroti",
        "kind": "строгая секретарша в конторе адвоката",
        "targetName": "Пейдж"
      },
      {
        "fromId": "dzhordzh",
        "kind": "неугомонный супруг уехавшей к родне тетушки",
        "targetName": "Мирте"
      }
    ],
    "situations": [
      {
        "id": "saymak_vedro_almazov_s1",
        "text": "Рассказывая племяннику-адвокату о вечернем телематче в комнате для свиданий, арестованный сетует, что любимой команде не хватает хорошего стоппера и приличной отбивки.",
        "anchor": "стоппера",
        "answerId": "dzhordzh"
      },
      {
        "id": "saymak_vedro_almazov_s2",
        "text": "Разъярённый побегом узника из запертой камеры, самый несносный среди крючкотворов-законников штата звонит адвокату и обвиняет его в организации этой проделки.",
        "anchor": "крючкотворов-законников",
        "answerId": "charli"
      },
      {
        "id": "saymak_vedro_almazov_s3",
        "text": "Изучив через лупу загадочное полотно в полицейском участке, приезжий искусствовед объявляет спутнику в машине, что перед ними подлинная картина Тулуз-Лотрека из вашингтонского музея.",
        "anchor": "Тулуз-Лотрека",
        "answerId": "kelvin"
      },
      {
        "id": "saymak_vedro_almazov_s4",
        "text": "Разбирая в свалке будущего диковинный стеклянный куб, старик мысленно вызывает образ родного двора с гнездом иволги на кривой ветке дедовского вяза и румяного тыквенного пирога.",
        "anchor": "иволги",
        "answerId": "dzhordzh"
      },
      {
        "id": "saymak_vedro_almazov_s5",
        "text": "Шагая в сумерках по газону возле растущей горы выброшенной техники, ошеломлённый юрист сталкивается со своей секретаршей, несущей в охапке его собственные тома по юриспруденции.",
        "anchor": "юриспруденции",
        "answerId": "doroti"
      },
      {
        "id": "saymak_vedro_almazov_s6",
        "text": "Когда бесколёсная машина вместе с беглецом взмывает в ночное небо, военный делает вывод, что город посетил не инопланетянин, а владеющий новой звуковой речью евангелистский проповедник — точнее, назвав его евангелистским проповедником из далёкого будущего.",
        "anchor": "евангелистским",
        "answerId": "reynolds"
      }
    ]
  },
  {
    "id": "saymak_veter_chuzhogo_mira",
    "author": "К. Саймак",
    "title": "Ветер чужого мира",
    "file": "saymak_veter_chuzhogo_mira.txt",
    "displayName": "Ветер чужого мира.txt",
    "path": "saymak/saymak_veter_chuzhogo_mira.txt",
    "subdir": "Саймак",
    "characters": [
      {
        "id": "dekker",
        "name": "Том",
        "surname": "Деккер",
        "role": "командир группы межпланетной разведки",
        "acts": true,
        "action": "руководит развёртыванием укреплённой базы на покрытой джунглями планете, вступает через шлем в мысленный контакт с аборигеном и в финале осознаёт неизбежную гибель экспедиции из-за разрушения обработанного металла",
        "anchor": "ментографа"
      },
      {
        "id": "dzhekson",
        "name": "Дуг",
        "surname": "Джексон",
        "role": "молодой биохимик разведывательной группы",
        "acts": true,
        "action": "высказывает в рубке предчувствие роковой неудачи, приводит к командиру пойманного туземца и толкает по плечу вышедшего из строя робота, который замертво падает на землю",
        "anchor": "Джексон"
      },
      {
        "id": "karr",
        "surname": "Карр",
        "role": "педантичный капитан, командир подразделения Легиона",
        "acts": true,
        "action": "докладывает начальнику экспедиции о полной готовности солдат к высадке и не понимает вопроса о непреодолимой для Легиона опасности",
        "anchor": "вакцинированные"
      },
      {
        "id": "makdonald",
        "surname": "Макдональд",
        "role": "главный инженер группы межпланетной разведки",
        "acts": true,
        "action": "благодарит командира за застольную молитву о смирении, а ночью прибегает с докладом, что точная аппаратура корабля разрушена и взлёт невозможен",
        "anchor": "инжекторы"
      },
      {
        "id": "uoldron",
        "surname": "Уолдрон",
        "role": "антрополог экспедиции",
        "acts": true,
        "action": "замечает в деревне туземцев полное отсутствие металлических вещей, обнаруживает остановку ручных часов и выдвигает гипотезу о микроорганизме, пожирающем сплавы и закалённое железо",
        "anchor": "термообработке"
      },
      {
        "id": "dikson",
        "surname": "Диксон",
        "role": "биолог экспедиции",
        "acts": true,
        "action": "разглядывает на берегу реки похожих на детский рисунок гибких аборигенов и принимает грозное предупреждение гостя за пустой блеф",
        "anchor": "спичечные"
      },
      {
        "id": "freyni",
        "surname": "Фрейни",
        "role": "начальник геологической группы",
        "acts": true,
        "action": "намечает разведку недавно образовавшегося горного массива на западе и за вечерним кофе сетует на томительное ожидание высадки",
        "anchor": "Фрейни"
      },
      {
        "id": "dzharvis",
        "surname": "Джарвис",
        "role": "пилот разведывательного самолёта, вылетевший в юго-западный сектор",
        "acts": false
      },
      {
        "id": "donelli",
        "surname": "Донелли",
        "role": "напарник пилота в первом полёте к горному хребту",
        "acts": false
      },
      {
        "id": "friman",
        "surname": "Фриман",
        "role": "разведчик со второго реактивного самолёта",
        "acts": false
      },
      {
        "id": "dzhons",
        "surname": "Джонс",
        "role": "напарник со второго реактивного самолёта",
        "acts": false
      },
      {
        "id": "aborigen",
        "role": "чёрный нагой «спичечный» абориген, предрёкший землянам смерть на планете",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Десяток раз слетаешь, и это у тебя пройдет.",
        "speakerId": "dekker",
        "aboutId": "dzhekson"
      },
      {
        "quote": "Разрешите доложить, сэр!",
        "speakerId": "karr"
      },
      {
        "quote": "Отец наш, мы, слуги твои в неизведанной земле, находимся во власти",
        "speakerId": "dekker"
      },
      {
        "quote": "Мягко, плавно, как кошки.",
        "speakerId": "dikson"
      },
      {
        "quote": "Нас хотят испугать",
        "speakerId": "dikson"
      },
      {
        "quote": "Дальние лагеря не отвечают, сэр",
        "speakerId": "dzhekson"
      },
      {
        "quote": "Я уже знаю, Макдональд. Корабль не взлетит.",
        "speakerId": "dekker",
        "aboutId": "makdonald"
      },
      {
        "quote": "Радио не работает. И роботы мрут, как мухи.",
        "speakerId": "uoldron"
      }
    ],
    "hooks": [
      {
        "word": "ментографа",
        "rare": true,
        "leadsTo": "dekker"
      },
      {
        "word": "ментограф",
        "rare": true,
        "leadsTo": "dekker"
      },
      {
        "word": "Уолдроном",
        "rare": true,
        "leadsTo": "dikson"
      },
      {
        "word": "планетах-джунглях",
        "rare": true,
        "leadsTo": "dekker"
      },
      {
        "word": "картографируют",
        "rare": true,
        "leadsTo": "dekker"
      },
      {
        "word": "конвейерную",
        "rare": true,
        "leadsTo": "dekker"
      },
      {
        "word": "эксплуатационную",
        "rare": true,
        "leadsTo": "dekker"
      },
      {
        "word": "вакцинированные",
        "rare": true,
        "leadsTo": "karr"
      },
      {
        "word": "педантичность",
        "rare": true,
        "leadsTo": "karr"
      },
      {
        "word": "робот-официант",
        "rare": true,
        "leadsTo": "dekker"
      },
      {
        "word": "спичечные",
        "rare": true,
        "leadsTo": "dikson"
      },
      {
        "word": "биохимик",
        "rare": true,
        "leadsTo": "dzhekson"
      },
      {
        "word": "картографирование",
        "rare": true,
        "leadsTo": "dekker"
      },
      {
        "word": "минералоги",
        "rare": true,
        "leadsTo": "dekker"
      },
      {
        "word": "метеостанции",
        "rare": true,
        "leadsTo": "dekker"
      },
      {
        "word": "инжекторы",
        "rare": true,
        "leadsTo": "makdonald"
      },
      {
        "word": "радиоаппаратура",
        "rare": true,
        "leadsTo": "dekker"
      },
      {
        "word": "микроорганизм",
        "rare": true,
        "leadsTo": "uoldron"
      },
      {
        "word": "термообработке",
        "rare": true,
        "leadsTo": "uoldron"
      }
    ],
    "relations": [
      {
        "fromId": "dikson",
        "kind": "биолог, стоявший на наблюдательной палубе вместе с антропологом",
        "targetName": "Уолдроном"
      },
      {
        "fromId": "dzhekson",
        "kind": "молодой биохимик в команде, которой руководит",
        "targetName": "Деккер"
      }
    ],
    "situations": [
      {
        "id": "saymak_veter_chuzhogo_mira_s1",
        "text": "Войдя в рубку корабля, молодой биохимик подходит к изогнутому иллюминатору и с тревогой вглядывается в мрачные джунгли чужой планеты.",
        "anchor": "биохимик",
        "answerId": "dzhekson"
      },
      {
        "id": "saymak_veter_chuzhogo_mira_s2",
        "text": "Размышляя после доклада вышколенного офицера о суровых порядках Легиона, командир отмечает, как служба в нём позволяет людям оттачивать врождённую педантичность.",
        "anchor": "педантичность",
        "answerId": "karr"
      },
      {
        "id": "saymak_veter_chuzhogo_mira_s3",
        "text": "Наблюдая с палубы перед закатом за берегом реки, биолог замечает странных тонконогих существ, выглядящих совсем как спичечные человечки с детского рисунка.",
        "anchor": "спичечные",
        "answerId": "dikson"
      },
      {
        "id": "saymak_veter_chuzhogo_mira_s4",
        "text": "Преодолевая внутреннее отвращение перед контактом с чужим разумом, седой начальник базы надевает гладкий шлем ментографа и жестом предлагает второй приведённому туземцу.",
        "anchor": "ментографа",
        "answerId": "dekker"
      },
      {
        "id": "saymak_veter_chuzhogo_mira_s5",
        "text": "Вбежав ночью в брезентовый павильон, главный инженер в отчаянии сообщает командиру, что крупные узлы звездолёта ещё целы, но тонкие инжекторы и приборы вышли из строя.",
        "anchor": "инжекторы",
        "answerId": "makdonald"
      },
      {
        "id": "saymak_veter_chuzhogo_mira_s6",
        "text": "Пытаясь объяснить стремительную гибель роботов и радиосвязи, антрополог предполагает, что местная среда или неведомая бактерия разъедает железо, подвергнутое термообработке.",
        "anchor": "термообработке",
        "answerId": "uoldron"
      }
    ]
  },
  {
    "id": "saymak_vospitelly",
    "author": "К. Саймак",
    "title": "Воспителлы",
    "file": "saymak_vospitelly.txt",
    "displayName": "Воспителлы.txt",
    "path": "saymak/saymak_vospitelly.txt",
    "subdir": "Саймак",
    "characters": [
      {
        "id": "din",
        "name": "Джонсон",
        "surname": "Дин",
        "role": "инспектор милвиллской школы второй ступени",
        "acts": true,
        "action": "пытается понять причину раннего взросления школьников, навещает инопланетных воспитательниц, общается с учениками в аптеке и возвращается в дом чужаков за ощущением детства",
        "anchor": "милвиллской"
      },
      {
        "id": "higgins",
        "name": "Джерри",
        "surname": "Хиггинс",
        "role": "тренер школьной команды по регби",
        "acts": true,
        "action": "возмущается отказом сильнейших игроков выступать за школьную команду ради учёбы и жалуется инспектору",
        "anchor": "регбист"
      },
      {
        "id": "staffi",
        "name": "Стаффи",
        "role": "школьный уборщик",
        "acts": true,
        "action": "следит за уборочными машинами в школе и высказывает инспектору догадку, что инопланетные воспитательницы слишком быстро развивают детей",
        "anchor": "автопротирателями"
      },
      {
        "id": "mildred",
        "name": "Милдред",
        "surname": "Андерсон",
        "role": "бывшая ученица школы, молодая мать (в школе по прозвищу Трещотка)",
        "acts": true,
        "action": "встречает инспектора на улице с маленьким сыном и восторженно рассказывает, что чужаки сидят с детьми бесплатно",
        "anchor": "Линкольн-стрит"
      },
      {
        "id": "kerri",
        "name": "Керри",
        "role": "домоправительница инспектора",
        "acts": true,
        "action": "отчитывает опоздавшего к ужину хозяина дома и спешит уйти на вечернее заседание своего кружка",
        "anchor": "домоправительница"
      },
      {
        "id": "vospitella",
        "name": "Воспителла",
        "role": "одна из трёх инопланетных воспитательниц",
        "acts": true,
        "action": "принимает школьного инспектора в старом доме, показывает ему золотой волчок и признаётся, что чужаки живут за счёт детской радости и юности",
        "anchor": "Воспителла"
      },
      {
        "id": "martin",
        "name": "Боб",
        "surname": "Мартин",
        "role": "старшеклассник, бывший нападающий команды по регби",
        "acts": true,
        "action": "бросает регби ради занятий, приглашает школьного инспектора за столик в аптеке и предлагает подвезти его домой на машине",
        "anchor": "содовую"
      },
      {
        "id": "king",
        "name": "Рональд",
        "surname": "Кинг",
        "role": "старшеклассник, бывший защитник команды по регби",
        "acts": true,
        "action": "отказывается играть в регби в новом сезоне, приносит инспектору вторую чашечку кофе в аптеке и расспрашивает о знаменитом земляке-космонавте",
        "anchor": "милвиллец"
      },
      {
        "id": "dzhudi",
        "name": "Джуди",
        "surname": "Чарльсон",
        "role": "персонаж истории",
        "acts": true,
        "action": "возвращается вечером через школьный газон, а позже беседует с инспектором в аптеке и приглашает его заходить к ребятам по пятницам",
        "anchor": "турбодвигателями"
      },
      {
        "id": "donna",
        "name": "Донна",
        "surname": "Томпсон",
        "role": "старшеклассница",
        "acts": true,
        "action": "расспрашивает инспектора в аптеке о прошлом земляка-космонавта и перед закрытием мягко уводит старого учителя на улицу",
        "anchor": "заваруха"
      },
      {
        "id": "vudz",
        "name": "Джордж",
        "surname": "Вудз",
        "role": "старшеклассник",
        "acts": true,
        "action": "сидит с друзьями за столиком в аптеке и учтиво отодвигает стул для приглашённого школьного инспектора",
        "anchor": "Вудз"
      },
      {
        "id": "stajls",
        "name": "Леймонт",
        "surname": "Стайлс",
        "role": "уроженец города, межзвёздный скиталец, привёзший инопланетных воспитательниц",
        "acts": false
      },
      {
        "id": "genri_charlson",
        "name": "Генри",
        "surname": "Чарльсон",
        "role": "покойный дед старшеклассницы, энтузиаст космических двигателей",
        "acts": false
      },
      {
        "id": "hokins",
        "name": "Эйб",
        "surname": "Хокинс",
        "role": "старый житель города, сверстник инспектора и уборщика",
        "acts": false
      },
      {
        "id": "vilson",
        "surname": "Вилсон",
        "role": "прежний сосед по старой улице города",
        "acts": false
      },
      {
        "id": "beket",
        "surname": "Бекет",
        "role": "прежний сосед по старой улице города",
        "acts": false
      },
      {
        "id": "dzhonson_sosed",
        "surname": "Джонсон",
        "role": "прежний сосед по старой улице города",
        "acts": false
      },
      {
        "id": "rendom",
        "surname": "Рэндом",
        "role": "прежний сосед по старой улице города",
        "acts": false
      },
      {
        "id": "malchugan",
        "role": "маленький сын бывшей ученицы, посещающий дошкольную группу",
        "acts": false
      },
      {
        "id": "devushka_apteka",
        "role": "работница за стойкой в городской аптеке",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Ну, можете отменить состязание по регби в этом году",
        "speakerId": "higgins"
      },
      {
        "quote": "чтобы нападающий сам решил бросить игру?",
        "speakerId": "higgins",
        "aboutId": "martin"
      },
      {
        "quote": "Нашим ребятам не нужны спортивные надбавки",
        "speakerId": "din"
      },
      {
        "quote": "Это подметалка. Держу пари, она опять застряла в дверях.",
        "speakerId": "staffi"
      },
      {
        "quote": "Леймонт уехал в семнадцать лет. Зачем ему было оставаться?",
        "speakerId": "staffi"
      },
      {
        "quote": "Добрый вечер, Милдред. Ого, как вырос твой мальчик!",
        "speakerId": "din"
      },
      {
        "quote": "Ведь сегодня вечером у меня кружок",
        "speakerId": "kerri"
      },
      {
        "quote": "Пожалуйста, в это кресло",
        "speakerId": "vospitella",
        "aboutId": "din"
      },
      {
        "quote": "Разрешите перенести ваш кофе, сэр. Я не пролью ни капельки.",
        "speakerId": "martin",
        "aboutId": "din"
      },
      {
        "quote": "У меня здесь машина",
        "speakerId": "martin",
        "aboutId": "din"
      }
    ],
    "hooks": [
      {
        "word": "милвиллской",
        "rare": true,
        "leadsTo": "din"
      },
      {
        "word": "Милвилле",
        "rare": true,
        "leadsTo": "din"
      },
      {
        "word": "Багли",
        "rare": true,
        "leadsTo": "higgins"
      },
      {
        "word": "автощетки",
        "rare": true,
        "leadsTo": "staffi"
      },
      {
        "word": "автопротирателями",
        "rare": true,
        "leadsTo": "staffi"
      },
      {
        "word": "Воспителлы",
        "rare": true,
        "leadsTo": "vospitella"
      },
      {
        "word": "Воспителла",
        "rare": true,
        "leadsTo": "vospitella"
      },
      {
        "word": "милвиллцы",
        "rare": true,
        "leadsTo": "din"
      },
      {
        "word": "Линкольн-стрит",
        "rare": true,
        "leadsTo": "mildred"
      },
      {
        "word": "Трещоткой",
        "rare": true,
        "leadsTo": "mildred"
      },
      {
        "word": "милвиллец",
        "rare": true,
        "leadsTo": "king"
      },
      {
        "word": "регбист",
        "rare": true,
        "leadsTo": "higgins"
      },
      {
        "word": "турбодвигателями",
        "rare": true,
        "leadsTo": "dzhudi"
      },
      {
        "word": "подметалка",
        "rare": true,
        "leadsTo": "staffi"
      },
      {
        "word": "стипендиатов",
        "rare": true,
        "leadsTo": "din"
      },
      {
        "word": "домоправительница",
        "rare": true,
        "leadsTo": "kerri"
      },
      {
        "word": "шаровидная",
        "rare": true,
        "leadsTo": "din"
      },
      {
        "word": "ребячливости",
        "rare": true,
        "leadsTo": "vospitella"
      },
      {
        "word": "содовую",
        "rare": true,
        "leadsTo": "martin"
      },
      {
        "word": "заваруха",
        "rare": true,
        "leadsTo": "donna"
      }
    ],
    "relations": [
      {
        "fromId": "staffi",
        "kind": "сверстник и друг детства",
        "targetName": "Леймонт"
      }
    ],
    "situations": [
      {
        "id": "saymak_vospitelly_s1",
        "text": "Разгневанный школьный тренер врывается в кабинет инспектора и жалуется, что после отказа ведущих игроков команде не одержать победу даже над соперниками из Багли.",
        "anchor": "Багли",
        "answerId": "higgins"
      },
      {
        "id": "saymak_vospitelly_s2",
        "text": "Хромой школьный уборщик, управляющий автопротирателями и прочей уборочной техникой, уверяет инспектора, что инопланетные чужаки ускоряют взросление учеников.",
        "anchor": "автопротирателями",
        "answerId": "staffi"
      },
      {
        "id": "saymak_vospitelly_s3",
        "text": "На углу Линкольн-стрит бывшая выпускница школы останавливает инспектора и с восторгом рассказывает, что чужаки присматривают за малышами не за плату, а за цветы или картинки.",
        "anchor": "Линкольн-стрит",
        "answerId": "mildred"
      },
      {
        "id": "saymak_vospitelly_s4",
        "text": "Инопланетянка усаживает пожилого гостя в кресло, где в воздухе витают отголоски детского смеха и крутится драгоценный волчок, но старик не приемлет потерю ребячливости у местных подростков.",
        "anchor": "ребячливости",
        "answerId": "vospitella"
      },
      {
        "id": "saymak_vospitelly_s5",
        "text": "Преданная домоправительница сердито встречает опоздавшего к ужину школьного инспектора, оставляет на столе немытую посуду и спешит на вечернее собрание своего кружка.",
        "anchor": "домоправительница",
        "answerId": "kerri"
      },
      {
        "id": "saymak_vospitelly_s6",
        "text": "Старшеклассник, чьи друзья неторопливо пьют за столиком в аптеке содовую, подходит к стойке, приглашает старого школьного инспектора в компанию молодёжи и бережно переносит его чашку кофе.",
        "anchor": "содовую",
        "answerId": "martin"
      },
      {
        "id": "saymak_vospitelly_s7",
        "text": "Глядя вечером из школьного окна на спешащую по газону старшеклассницу, инспектор вспоминает её деда, который некогда увлекался турбодвигателями для космических стартов.",
        "anchor": "турбодвигателями",
        "answerId": "dzhudi"
      },
      {
        "id": "saymak_vospitelly_s8",
        "text": "Потрясённый встречей с молодёжью милвиллской школы, старый инспектор поздно вечером возвращается в дом инопланетянок, чувствуя, что одиноким старикам тоже необходимо тепло сохранённого детства.",
        "anchor": "милвиллской",
        "answerId": "din"
      }
    ]
  },
  {
    "id": "shchepetnev_vampir_katakomb",
    "author": "В. Щепетнев",
    "title": "Вампир катакомб",
    "file": "shchepetnev_vampir_katakomb.txt",
    "displayName": "Вампир катакомб.txt",
    "path": "shchepetnev/shchepetnev_vampir_katakomb.txt",
    "subdir": "Щепетнев",
    "characters": [
      {
        "id": "popescu",
        "name": "Георге",
        "surname": "Попеску",
        "role": "румынский пехотный капитан, до войны преподавал историю в бухарестском лицее",
        "acts": true,
        "action": "расследует таинственную гибель военных, спускается в катакомбы и выносит раненого сержанта",
        "anchor": "медиевист"
      },
      {
        "id": "ionel",
        "name": "Ионел",
        "role": "денщик капитана Попеску",
        "acts": true,
        "action": "приносит с одесского рынка продукты и слухи о ночном убийце",
        "anchor": "вермишели"
      },
      {
        "id": "sadoveanu",
        "surname": "Садовяну",
        "role": "полковник, заместитель одесского управления сигуранцы",
        "acts": true,
        "action": "расспрашивает капитана о вампире и неохотно соглашается на спуск отряда в катакомбы",
        "anchor": "Садовяну"
      },
      {
        "id": "infectionist",
        "role": "врач-инфекционист на вскрытии",
        "acts": false
      },
      {
        "id": "lieutenant",
        "role": "немецкий лейтенант у входа в катакомбы",
        "acts": false
      },
      {
        "id": "sergeant",
        "role": "немецкий сержант, бывший строитель метрополитена",
        "acts": false
      },
      {
        "id": "creature",
        "role": "хищное светящееся существо в катакомбах",
        "acts": false
      },
      {
        "id": "ceausescu",
        "surname": "Чаушеску",
        "role": "упоминается в финале",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Не исключено, что в городе эпидемия неизвестной болезни, противник мог применить особое бактериологическое оружие.",
        "speakerId": "popescu"
      },
      {
        "quote": "Поймать его возможно, но для этого потребуются люди и время. Много людей и много времени.",
        "speakerId": "popescu"
      },
      {
        "quote": "Сейчас же лучше заложить ходы, замуровать, привлекая для этого местное население, разъясняя ему всю опасность катакомб.",
        "speakerId": "popescu"
      }
    ],
    "hooks": [
      {
        "word": "медиевист",
        "rare": true,
        "leadsTo": "popescu"
      },
      {
        "word": "вермишели",
        "rare": true,
        "leadsTo": "ionel"
      },
      {
        "word": "аутопсии",
        "rare": true,
        "leadsTo": "popescu"
      },
      {
        "word": "метрополитена",
        "rare": true,
        "leadsTo": "popescu"
      }
    ],
    "relations": [
      {
        "fromId": "ionel",
        "kind": "денщик",
        "targetName": "Попеску"
      },
      {
        "fromId": "popescu",
        "kind": "подчинённый",
        "targetName": "Садовяну"
      }
    ],
    "situations": [
      {
        "id": "shchepetnev_vampir_katakomb_s1",
        "text": "Денщик возвращается с рынка с курицей для супа с домашней лапшой и пакетом вермишели, пересказывая пугающие городские слухи.",
        "anchor": "вермишели",
        "answerId": "ionel"
      },
      {
        "id": "shchepetnev_vampir_katakomb_s2",
        "text": "Раненого школьного учителя истории привлекают к расследованию в городе именно потому, что по специальности он медиевист.",
        "anchor": "медиевист",
        "answerId": "popescu"
      },
      {
        "id": "shchepetnev_vampir_katakomb_s3",
        "text": "Высокий чин тайной полиции вежливо осведомился, неужели приглашённый специалист начисто отрицает существование вампира.",
        "anchor": "вампира",
        "answerId": "sadoveanu"
      },
      {
        "id": "shchepetnev_vampir_katakomb_s4",
        "text": "За спасение раненого союзника из подземелья офицер получает к военной награде дубовые листья.",
        "anchor": "подземелья",
        "answerId": "popescu"
      }
    ]
  },
  {
    "id": "shchepetnev_vozvrashchenie_v_stihiyu",
    "author": "В. Щепетнев",
    "title": "Возвращение в Стихию",
    "file": "shchepetnev_vozvrashchenie_v_stihiyu.txt",
    "displayName": "Возвращение в Стихию.txt",
    "path": "shchepetnev/shchepetnev_vozvrashchenie_v_stihiyu.txt",
    "subdir": "Щепетнев",
    "characters": [
      {
        "id": "ipatov",
        "name": "Андрей",
        "surname": "Ипатов",
        "patronymic": "Андреевич",
        "role": "помещик Семилукского уезда, отставной офицер, англоман, увлечён йогой",
        "acts": true,
        "action": "бесследно пропадает во время утренней ванны со льдом, растворившись в воде, и ночью подаёт голос из пруда",
        "anchor": "англоманом"
      },
      {
        "id": "fonvizin",
        "name": "Иван",
        "surname": "Фонвизин",
        "patronymic": "Антонович",
        "role": "чиновник по особым поручениям, потомок знаменитого драматурга",
        "acts": true
      },
      {
        "id": "luka",
        "name": "Лука",
        "role": "старый камердинер Ипатова",
        "acts": true,
        "action": "приготавливает утреннюю ванну со льдом и первым обнаруживает исчезновение барина",
        "anchor": "махровой"
      },
      {
        "id": "pakhom",
        "name": "Пахом",
        "role": "молодой слуга, сын Луки",
        "acts": true,
        "action": "каждый вечер наполняет барскую ванну свежей речной водой",
        "anchor": "двадцативедерная"
      },
      {
        "id": "filimon",
        "name": "Филимон",
        "role": "кучер в усадьбе Ипатова",
        "acts": true,
        "action": "получает из окна барского дома приказ готовить коня к выезду",
        "anchor": "запрягать"
      },
      {
        "id": "kirill",
        "name": "Кирилл",
        "surname": "Матвеев",
        "role": "поповский сын, шутник",
        "acts": true,
        "action": "на спор пугает прохожих на набережной, изображая водяного человека",
        "anchor": "озоровавшего"
      },
      {
        "id": "kupriyanikha",
        "name": "Куприяниха",
        "role": "старая нянька Ипатова",
        "acts": false
      },
      {
        "id": "semenovna",
        "patronymic": "Семеновна",
        "role": "повариха в усадьбе",
        "acts": false
      },
      {
        "id": "valuev",
        "surname": "Валуев",
        "role": "соседний помещик, продавший мерина",
        "acts": false
      },
      {
        "id": "nephew",
        "role": "племянник Ипатова, получивший имение под опеку",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Ванна готова!",
        "speakerId": "luka",
        "aboutId": "ipatov"
      },
      {
        "quote": "Мне кажется, что я подошел к грани, перешагнув которую можно достигнуть абсолютного единства с природой.",
        "speakerId": "ipatov"
      },
      {
        "quote": "Я все-таки решился. Грош цена всем знаниям, если они пролежат втуне.",
        "speakerId": "ipatov"
      },
      {
        "quote": "легче будет вернуться. Если, конечно, мне захочется возвращаться...",
        "speakerId": "ipatov"
      },
      {
        "quote": "Мне здесь хорошо, а к возвращению я еще не готов. Годочков этак через пятьдесят... или через сто...",
        "speakerId": "ipatov",
        "aboutId": "fonvizin"
      },
      {
        "quote": "Видно, всю положенную мне рыбу я выловил в пруду ипатовской усадьбы.",
        "speakerId": "fonvizin"
      }
    ],
    "hooks": [
      {
        "word": "англоманом",
        "rare": true,
        "leadsTo": "ipatov"
      },
      {
        "word": "гунтеров",
        "rare": true,
        "leadsTo": "ipatov"
      },
      {
        "word": "смотрок",
        "rare": true,
        "leadsTo": "ipatov"
      },
      {
        "word": "Балаклавского",
        "rare": true,
        "leadsTo": "ipatov"
      },
      {
        "word": "левитировать",
        "rare": true,
        "leadsTo": "ipatov"
      },
      {
        "word": "грассирующий",
        "rare": true,
        "leadsTo": "ipatov"
      },
      {
        "word": "Радчино",
        "rare": true,
        "leadsTo": "fonvizin"
      },
      {
        "word": "сазаны",
        "rare": true,
        "leadsTo": "fonvizin"
      },
      {
        "word": "махровой",
        "rare": true,
        "leadsTo": "luka"
      },
      {
        "word": "двадцативедерная",
        "rare": true,
        "leadsTo": "pakhom"
      },
      {
        "word": "озоровавшего",
        "rare": true,
        "leadsTo": "kirill"
      }
    ],
    "relations": [
      {
        "fromId": "luka",
        "kind": "камердинер",
        "targetName": "Ипатов"
      }
    ],
    "situations": [
      {
        "id": "shchepetnev_vozvrashchenie_v_stihiyu_s1",
        "text": "Подражая британским привычкам, помещик заказывал на завтрак овсянку и каждое утро принимал холодную ванну со льдом.",
        "anchor": "овсянку",
        "answerId": "ipatov"
      },
      {
        "id": "shchepetnev_vozvrashchenie_v_stihiyu_s2",
        "text": "Старый камердинер заходит в ванную комнату с махровой простынёй в руках и обнаруживает, что барин бесследно исчез.",
        "anchor": "махровой",
        "answerId": "luka"
      },
      {
        "id": "shchepetnev_vozvrashchenie_v_stihiyu_s3",
        "text": "С вечера молодой слуга носит речную воду, пока огромная двадцативедерная ванна не наполняется до нужной отметки.",
        "anchor": "двадцативедерная",
        "answerId": "pakhom"
      },
      {
        "id": "shchepetnev_vozvrashchenie_v_stihiyu_s4",
        "text": "Ночью над тёмной водой пруда раздаётся знакомый грассирующий голос пропавшего хозяина усадьбы, просящий оставить его слуг в покое.",
        "anchor": "грассирующий",
        "answerId": "ipatov"
      },
      {
        "id": "shchepetnev_vozvrashchenie_v_stihiyu_s5",
        "text": "Чиновник задерживает на набережной озоровавшего поповского сына, который на спор изображал перед прохожими водяного.",
        "anchor": "озоровавшего",
        "answerId": "kirill"
      },
      {
        "id": "shchepetnev_vozvrashchenie_v_stihiyu_s6",
        "text": "После странного дела об исчезновении помещика заядлый рыболов продаёт дачу: крупные сазаны больше не идут к нему на крючок.",
        "anchor": "сазаны",
        "answerId": "fonvizin"
      }
    ]
  },
  {
    "id": "shchepetnev_tayna_abbata_demero",
    "author": "В. Щепетнев",
    "title": "Тайна Аббата Демеро",
    "file": "shchepetnev_tayna_abbata_demero.txt",
    "displayName": "Тайна Аббата Демеро.txt",
    "path": "shchepetnev/shchepetnev_tayna_abbata_demero.txt",
    "subdir": "Щепетнев",
    "characters": [
      {
        "id": "iero",
        "name": "Иеро",
        "surname": "Дистин",
        "role": "молодой священник, бывший семинарист, вернувшийся с севера",
        "acts": true,
        "action": "уступает в учебном бою наставнику, обнаруживает серьгу оборотня со статис-полем и становится помощником заклинателя",
        "anchor": "рэтлемута"
      },
      {
        "id": "tos",
        "name": "Тос",
        "role": "старый мастер и наставник семинаристов по боевому искусству",
        "acts": true,
        "action": "побеждает ученика в поединке и объясняет, что главная схватка идёт между разумами",
        "anchor": "тилистника"
      },
      {
        "id": "olberg",
        "surname": "Ольберг",
        "role": "семинарист на занятии по борьбе",
        "acts": true,
        "action": "спрашивает наставника, зачем тренировать тело, если побеждает дух",
        "anchor": "мускулатуру"
      },
      {
        "id": "airon",
        "name": "Айрон",
        "surname": "Гальс",
        "role": "сокурсник Иеро по семинарии",
        "acts": true,
        "action": "занимает место священника в северном поселении вместо вернувшегося товарища",
        "anchor": "однокорытник"
      },
      {
        "id": "demero",
        "surname": "Демеро",
        "role": "глава аббатства, советник, бывший декан семинарии",
        "acts": true,
        "action": "уничтожает проникшего в кабинет оборотня, собирает чёрную пыль во флягу и придумывает официальную версию для горожан",
        "anchor": "транспортировка"
      },
      {
        "id": "boyan",
        "name": "Боян",
        "role": "одноглазый начальник стражи аббатства",
        "acts": true,
        "action": "ведёт расследование нападения, подозревает гостя и залпом осушает флягу аббата",
        "anchor": "дознавательную"
      },
      {
        "id": "tomas",
        "name": "Томас",
        "role": "великий заклинатель из восточных провинций Атвианского союза",
        "acts": true,
        "action": "с порога разоблачает инсценировку в кабинете и замечает наблюдателя за вентиляционной решёткой",
        "anchor": "коробейнику"
      },
      {
        "id": "ritor",
        "role": "дежурный младшекурсник-ритор в тире",
        "acts": false
      },
      {
        "id": "shugaddan",
        "name": "Шугаддан-Оглы",
        "role": "северный шаман, подаривший меч",
        "acts": false
      },
      {
        "id": "kelvin",
        "surname": "Келвин",
        "role": "покойный священник северного поселения",
        "acts": false
      },
      {
        "id": "gint",
        "surname": "Гинт",
        "role": "погибший декан семинарии",
        "acts": false
      },
      {
        "id": "avelin",
        "surname": "Авелин",
        "role": "погибший дежурный семинарист в Доме Советов",
        "acts": false
      },
      {
        "id": "messenger",
        "role": "посыльный Дома Советов",
        "acts": false
      },
      {
        "id": "metamorph",
        "role": "оборотень-метаморф из Иномирья",
        "acts": false
      },
      {
        "id": "rudi",
        "name": "Руди",
        "surname": "Ап",
        "role": "упоминаемый бывший семинарист",
        "acts": false
      },
      {
        "id": "leksiy",
        "name": "Лек-Сий",
        "role": "упоминаемый древний пророк",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Твоя ошибка, Иеро, состоит в том, что ты вступил в схватку без желания победить",
        "speakerId": "tos",
        "aboutId": "iero"
      },
      {
        "quote": "бьются не мышцы, не кости, не глаза даже. Бой идет между сознаниями, разумами.",
        "speakerId": "tos"
      },
      {
        "quote": "тогда зачем мы упражняемся? Зачем развиваем мускулатуру и дыхание?",
        "speakerId": "olberg",
        "aboutId": "tos"
      },
      {
        "quote": "Укрепляя мышцы вы укрепляете дух, сознание. Сила дает уверенность, уверенность дает спокойствие.",
        "speakerId": "tos",
        "aboutId": "olberg"
      },
      {
        "quote": "А младшего Авелина мы сделаем героем. Он в схватке уничтожил врага, но и сам пал смертью храбрых.",
        "speakerId": "demero"
      },
      {
        "quote": "ствол и крона на виду, но без могучих корней, скрытых от глаз, ему не выжить.",
        "speakerId": "demero",
        "aboutId": "iero"
      },
      {
        "quote": "Я и без ментоскопии не чувствую вашего раскаяния.",
        "speakerId": "boyan",
        "aboutId": "tomas"
      }
    ],
    "hooks": [
      {
        "word": "Трокс-бальзамом",
        "rare": true,
        "leadsTo": "iero"
      },
      {
        "word": "камляскинского",
        "rare": true,
        "leadsTo": "iero"
      },
      {
        "word": "рэтлемута",
        "rare": true,
        "leadsTo": "iero"
      },
      {
        "word": "дортуарах",
        "rare": true,
        "leadsTo": "iero"
      },
      {
        "word": "тилистника",
        "rare": true,
        "leadsTo": "tos"
      },
      {
        "word": "киллмена",
        "rare": true,
        "leadsTo": "tos"
      },
      {
        "word": "однокорытник",
        "rare": true,
        "leadsTo": "airon"
      },
      {
        "word": "дознавательную",
        "rare": true,
        "leadsTo": "boyan"
      },
      {
        "word": "Реванский",
        "rare": true,
        "leadsTo": "boyan"
      },
      {
        "word": "коробейнику",
        "rare": true,
        "leadsTo": "tomas"
      },
      {
        "word": "Аргента",
        "rare": true,
        "leadsTo": "tomas"
      }
    ],
    "relations": [
      {
        "fromId": "tomas",
        "kind": "учитель",
        "targetName": "Дистин"
      }
    ],
    "situations": [
      {
        "id": "shchepetnev_tayna_abbata_demero_s1",
        "text": "Старый наставник выпивает прохладный отвар тилистника из серебряной чаши и с юношеской лёгкостью поднимается на ноги.",
        "anchor": "тилистника",
        "answerId": "tos"
      },
      {
        "id": "shchepetnev_tayna_abbata_demero_s2",
        "text": "Один из учеников недоумённо спрашивает мастера, зачем вообще укреплять мускулатуру и дыхание, если поединок ведут разумы.",
        "anchor": "мускулатуру",
        "answerId": "olberg"
      },
      {
        "id": "shchepetnev_tayna_abbata_demero_s3",
        "text": "Вернувшись с далёкого севера, молодой священник вдруг принялся щеголять в нарядном костюме из камляскинского оленя.",
        "anchor": "камляскинского",
        "answerId": "iero"
      },
      {
        "id": "shchepetnev_tayna_abbata_demero_s4",
        "text": "Место священника в северном приходе занимает бывший семинарский однокорытник героя, которого тот считает способнее себя.",
        "anchor": "однокорытник",
        "answerId": "airon"
      },
      {
        "id": "shchepetnev_tayna_abbata_demero_s5",
        "text": "Подозрительный начальник стражи предлагает немедленно доставить в дознавательную каждого, у кого найдётся похожая серьга.",
        "anchor": "дознавательную",
        "answerId": "boyan"
      },
      {
        "id": "shchepetnev_tayna_abbata_demero_s6",
        "text": "Невысокий гость с голосом, больше подходящим мелкому коробейнику, с первого взгляда разгадывает, что в кабинете побывал оборотень.",
        "anchor": "коробейнику",
        "answerId": "tomas"
      }
    ]
  },
  {
    "id": "shchepetnev_te_kto_ryadom",
    "author": "В. Щепетнев",
    "title": "Те, кто рядом",
    "file": "shchepetnev_te_kto_ryadom.txt",
    "displayName": "Те, кто рядом.txt",
    "path": "shchepetnev/shchepetnev_te_kto_ryadom.txt",
    "subdir": "Щепетнев",
    "characters": [
      {
        "id": "alekhin",
        "name": "Александр",
        "surname": "Алехин",
        "role": "следователь, будущий чемпион мира по шахматам",
        "acts": true,
        "action": "разыскивает пропавшие хлебные эшелоны и обнаруживает горы зерна с полчищами крыс на заброшенных складах",
        "anchor": "шахматам"
      },
      {
        "id": "blake",
        "name": "Николас",
        "surname": "Блейк",
        "role": "бывший выпускник истфака МГУ, моряк, автор книги «Потаенная раса»",
        "acts": true,
        "action": "сходит на берег с судна в канадском порту, попадает под суд после пожара на корабле и выдвигает гипотезу о гипнозе разумных крыс",
        "anchor": "траулера"
      },
      {
        "id": "heller",
        "surname": "Хеллер",
        "role": "капитан и владелец старого судна «Лотта»",
        "acts": true,
        "action": "за месяц до рокового рейса страхует своё судно на крупную сумму и погибает при пожаре",
        "anchor": "судовладелец"
      },
      {
        "id": "garfield",
        "name": "Джон",
        "surname": "Гарфилд",
        "role": "случайный свидетель на судебном процессе",
        "acts": true,
        "action": "фотографирует на побережье свою семью, и на его снимке запечатлевается корабельная шлюпка, полная крыс",
        "anchor": "купающееся"
      },
      {
        "id": "khutchenko",
        "surname": "Хутченко",
        "role": "бывший миллионер-мукомол, прежний хозяин складов",
        "acts": false
      },
      {
        "id": "kukhar",
        "surname": "Кухарь",
        "role": "упоминаемый главарь пропавшей шайки",
        "acts": false
      },
      {
        "id": "tall_man",
        "role": "неизвестный высокий человек с мандатом",
        "acts": false
      },
      {
        "id": "fake_commander",
        "role": "мнимый командир химического отряда",
        "acts": false
      },
      {
        "id": "elevator_chief",
        "role": "начальник элеватора",
        "acts": false
      },
      {
        "id": "prosecutor",
        "role": "прокурор на суде",
        "acts": false
      },
      {
        "id": "lawyer",
        "role": "адвокат защиты",
        "acts": false
      },
      {
        "id": "rats",
        "role": "разумные крысы, гипнотизирующие людей",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "крысы давно образовали параллельную человеческой разумную расу и заселяют землю, эксплуатируя представителей Homo Sapiens.",
        "speakerId": "blake"
      },
      {
        "quote": "крыса не принимает человеческий облик физически, но заставляет человека видеть в себе собрата.",
        "speakerId": "blake"
      }
    ],
    "hooks": [
      {
        "word": "эшелонов",
        "rare": true,
        "leadsTo": "alekhin"
      },
      {
        "word": "мукомолу",
        "rare": true,
        "leadsTo": "alekhin"
      },
      {
        "word": "дератизации",
        "rare": true,
        "leadsTo": "alekhin"
      },
      {
        "word": "траулера",
        "rare": true,
        "leadsTo": "blake"
      },
      {
        "word": "механиком-мотористом",
        "rare": true,
        "leadsTo": "blake"
      },
      {
        "word": "пасюка",
        "rare": true,
        "leadsTo": "blake"
      },
      {
        "word": "мета-организм",
        "rare": true,
        "leadsTo": "blake"
      },
      {
        "word": "судовладелец",
        "rare": true,
        "leadsTo": "heller"
      },
      {
        "word": "купающееся",
        "rare": true,
        "leadsTo": "garfield"
      }
    ],
    "relations": [
      {
        "fromId": "blake",
        "kind": "механик",
        "targetName": "Хеллер"
      }
    ],
    "situations": [
      {
        "id": "shchepetnev_te_kto_ryadom_s1",
        "text": "Молодой следователь и будущий чемпион мира по шахматам ведёт розыск хлебных составов, бесследно пропавших уже в черте города.",
        "anchor": "шахматам",
        "answerId": "alekhin"
      },
      {
        "id": "shchepetnev_te_kto_ryadom_s2",
        "text": "Бывший московский историк устраивается моряком, а во время стоянки в канадском порту сбегает с рыболовного траулера.",
        "anchor": "траулера",
        "answerId": "blake"
      },
      {
        "id": "shchepetnev_te_kto_ryadom_s3",
        "text": "Расчётливый судовладелец незадолго до гибели старого корабля оформляет новый страховой договор на максимальную сумму.",
        "anchor": "судовладелец",
        "answerId": "heller"
      },
      {
        "id": "shchepetnev_te_kto_ryadom_s4",
        "text": "Отец, снимавший на морском берегу своё купающееся семейство, неожиданно предоставляет суду главную фотоулику со шлюпкой.",
        "anchor": "купающееся",
        "answerId": "garfield"
      }
    ]
  },
  {
    "id": "shefner_dyadya_s_bolshoy_bukvy",
    "author": "В. С. Шефнер",
    "title": "Дядя с большой буквы, или Великая Пауза",
    "file": "shefner_dyadya_s_bolshoy_bukvy.txt",
    "displayName": "Дядя с большой буквы, или Великая Пауза.txt",
    "path": "shefner/shefner_dyadya_s_bolshoy_bukvy.txt",
    "subdir": "Шефнер",
    "characters": [
      {
        "id": "nezverev",
        "name": "Виктор",
        "surname": "Незверев",
        "patronymic": "Электронович",
        "role": "рассказчик, непризнанный ученый-любитель и работник ларька при ленинградской бане",
        "acts": true,
        "action": "хранит тридцать лет тайну Великой Паузы, умеет шевелить волосами на голове и продолжает разрабатывать научную теорию своего дяди",
        "anchor": "собственноножно"
      },
      {
        "id": "openyshev",
        "name": "Афедрон",
        "surname": "Опенышев",
        "patronymic": "Митрофанович",
        "role": "дядя рассказчика, бывший калькулятор во Дворце Быта и создатель Теории Хвостоглавия",
        "acts": true,
        "action": "пишет труд о доисторических хвостах на головах людей и с помощью инопланетного прибора временно лишает нефть на Земле горючести, чтобы избавиться от шума машин",
        "anchor": "хвостоглавию"
      },
      {
        "id": "ellada",
        "name": "Эллада",
        "patronymic": "Васильевна",
        "role": "тетя рассказчика, жена Дяди",
        "acts": true,
        "action": "ведет дачное хозяйство в Новых Пеньках, возмущается мотоциклистами и просит повременить с отключением горючести нефти, чтобы сварить обед и закупить дров",
        "anchor": "холуяжа"
      },
      {
        "id": "presmykanec",
        "name": "Пресмыканец",
        "role": "сосед Дяди по даче, совладелец домика и подхалим из полунаучного учреждения",
        "acts": true,
        "action": "угодливо льстит Дяде и подает идею сделать всю нефть на суше негорючей, рассчитывая заодно насолить своей бывшей жене-диссертантке",
        "anchor": "подхалимажа"
      },
      {
        "id": "direktor_bani",
        "role": "директор ленинградской бани",
        "acts": false
      },
      {
        "id": "karakatidyanka",
        "role": "инопланетянка с планеты Каракатида, руководительница детской экскурсии",
        "acts": false
      },
      {
        "id": "byvshaya_zhena",
        "role": "бывшая молодая жена соседа, специалистка по нефти в НИИ",
        "acts": false
      },
      {
        "id": "shefner_poet",
        "name": "Вадим",
        "surname": "Шефнер",
        "role": "поэт, чье телевыступление отменили во время Великой Паузы",
        "acts": false
      },
      {
        "id": "miheevy",
        "surname": "Михеевых",
        "role": "соседи в поселке, предлагавшие дрова",
        "acts": false
      },
      {
        "id": "mushkiny",
        "surname": "Мушкины",
        "role": "соседи, противники Теории Хвостоглавия",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Как повкуснела вода в нашем колодце!",
        "speakerId": "presmykanec",
        "aboutId": "openyshev"
      },
      {
        "quote": "Проклятая автомобилизация!",
        "speakerId": "openyshev"
      },
      {
        "quote": "Пошевели головным покровом, мой юный друг, утешь меня!",
        "speakerId": "openyshev",
        "aboutId": "nezverev"
      },
      {
        "quote": "А вы не боитесь, что мы тут на Земле такое отчудим, что потом век",
        "speakerId": "ellada"
      },
      {
        "quote": "Ваш могучий мозг не нуждается ни в какой стимуляции!",
        "speakerId": "presmykanec",
        "aboutId": "openyshev"
      },
      {
        "quote": "Кардинальное решение имеется только одно",
        "speakerId": "presmykanec"
      },
      {
        "quote": "Что вы! Что вы! У спирта же совсем другая формула!",
        "speakerId": "presmykanec"
      },
      {
        "quote": "Наконец-то я творю в нормальных условиях!",
        "speakerId": "openyshev"
      },
      {
        "quote": "Элладушка, поищи-ка в кухне спички, у меня все вышли!",
        "speakerId": "openyshev",
        "aboutId": "ellada"
      },
      {
        "quote": "заклятые враги моей Теории Хвостоглавия!",
        "speakerId": "openyshev"
      }
    ],
    "hooks": [
      {
        "word": "альфатобусы",
        "rare": true,
        "leadsTo": "nezverev"
      },
      {
        "word": "альфамашинными",
        "rare": true,
        "leadsTo": "nezverev"
      },
      {
        "word": "альфалайнеры",
        "rare": true,
        "leadsTo": "nezverev"
      },
      {
        "word": "собственноножно",
        "rare": true,
        "leadsTo": "nezverev"
      },
      {
        "word": "банно-научного",
        "rare": true,
        "leadsTo": "nezverev"
      },
      {
        "word": "Электронович",
        "rare": true,
        "leadsTo": "nezverev"
      },
      {
        "word": "холуяжа",
        "rare": true,
        "leadsTo": "ellada"
      },
      {
        "word": "подхалимажа",
        "rare": true,
        "leadsTo": "presmykanec"
      },
      {
        "word": "повкуснела",
        "rare": true,
        "leadsTo": "presmykanec"
      },
      {
        "word": "Внеэвклидовом",
        "rare": true,
        "leadsTo": "nezverev"
      },
      {
        "word": "Загалактических",
        "rare": true,
        "leadsTo": "nezverev"
      },
      {
        "word": "Афедрон",
        "rare": true,
        "leadsTo": "openyshev"
      },
      {
        "word": "хвостоголовых",
        "rare": true,
        "leadsTo": "openyshev"
      },
      {
        "word": "Хвостоглавие",
        "rare": true,
        "leadsTo": "openyshev"
      },
      {
        "word": "хвостоглавию",
        "rare": true,
        "leadsTo": "openyshev"
      },
      {
        "word": "Каракатиду",
        "rare": true,
        "leadsTo": "openyshev"
      },
      {
        "word": "каракатидян",
        "rare": true,
        "leadsTo": "openyshev"
      },
      {
        "word": "хвостизации",
        "rare": true,
        "leadsTo": "openyshev"
      },
      {
        "word": "Элладушка",
        "rare": true,
        "leadsTo": "ellada"
      },
      {
        "word": "беломорину",
        "rare": true,
        "leadsTo": "openyshev"
      },
      {
        "word": "клаксонил",
        "rare": true,
        "leadsTo": "nezverev"
      },
      {
        "word": "Ларешница",
        "rare": true,
        "leadsTo": "nezverev"
      },
      {
        "word": "скалькулировал",
        "rare": true,
        "leadsTo": "openyshev"
      },
      {
        "word": "паллиатив",
        "rare": true,
        "leadsTo": "presmykanec"
      },
      {
        "word": "керогазов",
        "rare": true,
        "leadsTo": "presmykanec"
      },
      {
        "word": "нефтепромыслах",
        "rare": true,
        "leadsTo": "nezverev"
      },
      {
        "word": "никелированную",
        "rare": true,
        "leadsTo": "openyshev"
      }
    ],
    "relations": [
      {
        "fromId": "nezverev",
        "kind": "племянник",
        "targetName": "Опенышев"
      },
      {
        "fromId": "ellada",
        "kind": "тетя Виктора и супруга Дяди",
        "targetName": "Незверев"
      },
      {
        "fromId": "presmykanec",
        "kind": "угодливый сосед по даче",
        "targetName": "Афедрон"
      },
      {
        "fromId": "openyshev",
        "kind": "муж",
        "targetName": "Эллада"
      }
    ],
    "situations": [
      {
        "id": "shefner_dyadya_s_bolshoy_bukvy_s1",
        "text": "Пожилой работник банного ларька в двадцать первом веке бесплатно раздает посетителям веники с мочалками и иногда собственноножно выходит в предбанник, чтобы опрашивать мужчин по научному вопроснику.",
        "anchor": "собственноножно",
        "answerId": "nezverev"
      },
      {
        "id": "shefner_dyadya_s_bolshoy_bukvy_s2",
        "text": "Чудаковатый пенсионер ходит летом по соседним селениям с опросным листом и пытается отыскать у дачников признаки склонности к хвостоглавию, из-за чего длинноволосые юноши на него обижаются.",
        "anchor": "хвостоглавию",
        "answerId": "openyshev"
      },
      {
        "id": "shefner_dyadya_s_bolshoy_bukvy_s3",
        "text": "Острая на язык хозяйка дачи за глаза высмеивает угодливого соседа как мастера низшего холуяжа, а перед глобальным экспериментом с нефтью спешит в последний раз сварить обед на керосине.",
        "anchor": "холуяжа",
        "answerId": "ellada"
      },
      {
        "id": "shefner_dyadya_s_bolshoy_bukvy_s4",
        "text": "Постоянно заискивающий сосед восторженно уверяет у окошка с ведром, будто с приездом кристально чистого ученого колодезная вода заметно повкуснела.",
        "anchor": "повкуснела",
        "answerId": "presmykanec"
      },
      {
        "id": "shefner_dyadya_s_bolshoy_bukvy_s5",
        "text": "Гостья с далекой планеты вручает земному мыслителю плоский сувенирный прибор каракатидян, способный глобально исполнить лишь два любых пожелания.",
        "anchor": "каракатидян",
        "answerId": "openyshev"
      },
      {
        "id": "shefner_dyadya_s_bolshoy_bukvy_s6",
        "text": "Отправившись за папиросами на велосипеде среди замерших на шоссе машин, подросток радуется тому, что ни один водитель больше не клаксонил ему за спиной.",
        "anchor": "клаксонил",
        "answerId": "nezverev"
      },
      {
        "id": "shefner_dyadya_s_bolshoy_bukvy_s7",
        "text": "Оставшись без спичек, заядлый курильщик достает из стола забытую братом никелированную зажигалку, но из-за отмены горючести бензина не может прикурить и возвращает нефть в прежнее состояние.",
        "anchor": "никелированную",
        "answerId": "openyshev"
      }
    ]
  },
  {
    "id": "shefner_zapozdaly_strelok",
    "author": "В. С. Шефнер",
    "title": "Запоздалый стрелок, или Крылья провинциала",
    "file": "shefner_zapozdaly_strelok.txt",
    "displayName": "Запоздалый стрелок, или Крылья провинциала.txt",
    "path": "shefner/shefner_zapozdaly_strelok.txt",
    "subdir": "Шефнер",
    "characters": [
      {
        "id": "vozmozhny",
        "name": "Алексей",
        "surname": "Возможный",
        "patronymic": "Потапович",
        "role": "сельский почтовый работник и изобретатель личных машущих крыльев из села Ямщикова",
        "acts": true,
        "action": "конструирует индивидуальные машущие крылья для доставки почты в распутицу, переживает бюрократическую волокиту в столице и возвращается работать начальником почты в родное село",
        "anchor": "крылизацию"
      },
      {
        "id": "serafima",
        "name": "Серафима",
        "patronymic": "Дмитриевна",
        "role": "сельская почтальонша, мать Алексея Возможного",
        "acts": true,
        "action": "разносит корреспонденцию по таежным деревням в распутицу, скептически относится к затее сына с крыльями и никогда ими не пользуется",
        "anchor": "Омшары"
      },
      {
        "id": "katya",
        "name": "Екатерина",
        "surname": "Радугина",
        "patronymic": "Сергеевна",
        "role": "невеста, а затем жена Алексея Возможного, работница сельского ветеринарного пункта",
        "acts": true,
        "action": "учится заочно на ветеринара, сшивает холст для крыльев рыболовной леской и шьет непромокаемый чехол, спасший крылья мужа в сыром подвале",
        "anchor": "пуговицами-леденцами"
      },
      {
        "id": "biryukov",
        "name": "Петр",
        "surname": "Бирюков",
        "patronymic": "Степанович",
        "role": "счетовод и местный шахматный чемпион в Ямщикове",
        "acts": false
      },
      {
        "id": "prokushev",
        "name": "Андрей",
        "surname": "Прокушев",
        "role": "местный художник в Ямщикове",
        "acts": false
      },
      {
        "id": "taraev",
        "name": "Николай",
        "surname": "Тараев",
        "role": "молодой письмоносец и сельский поэт",
        "acts": false
      },
      {
        "id": "tabaneev",
        "name": "Михаил",
        "surname": "Табанеев",
        "patronymic": "Андреевич",
        "role": "добродушный местный столяр в селе Ямщикове",
        "acts": true,
        "action": "снабжает Алексея сухими дощечками и планочками для изготовления крыльев и пытается выпросить готовые крылья, чтобы полетать под хмельком",
        "anchor": "электронно-бионический"
      },
      {
        "id": "dobryshev",
        "name": "Митя",
        "surname": "Добрышев",
        "role": "десятиклассник, старший из ребят школьного кружка авиамоделистов",
        "acts": false
      },
      {
        "id": "celovalnikova",
        "name": "Света",
        "surname": "Целовальникова",
        "role": "заведующая сельпо в Ямщикове",
        "acts": true,
        "action": "встречает прилетевшего за покупками Алексея на крылечке магазина и придирчиво расспрашивает о грузоподъемности и скорости его крыльев",
        "anchor": "грузоподъем"
      },
      {
        "id": "mogilan",
        "name": "Леонид",
        "surname": "Могилан",
        "role": "областной журналист, пишущий штампами и сочиняющий стихи на сельхозтему",
        "acts": true,
        "action": "приезжает в Ямщиково проверять слухи и публикует разгромный газетный фельетон против полетов Алексея Возможного, невольно привлекая к изобретателю внимание центральной прессы",
        "anchor": "заушательской"
      },
      {
        "id": "antitezova",
        "name": "Нина",
        "surname": "Антитезова",
        "role": "известная журналистка, автор дружественной статьи «Сельский Дедал»",
        "acts": false
      },
      {
        "id": "bryunet",
        "name": "Брюнет",
        "role": "попутчик Алексея в поезде, изобретатель антиалкогольного ящика-копилки",
        "acts": true,
        "action": "везет на слет изобретателей железный сундучок для денег с замком, реагирующим на спиртной запах",
        "anchor": "антиалкогольный"
      },
      {
        "id": "ryzhiy",
        "name": "Рыжий",
        "role": "попутчик Алексея в купе, создатель цельнометаллической электрической пробки",
        "acts": true,
        "action": "хвалится в поезде вечной металлической электропробкой, которая уцелеет даже тогда, когда от короткого замыкания сгорит весь дом",
        "anchor": "Неперегорающая"
      },
      {
        "id": "starikan",
        "name": "Старикан",
        "role": "пожилой попутчик в купе, создатель пятилитровой Микстуры Долголетия",
        "acts": true,
        "action": "демонстрирует бутыль гремучей смеси из керосина, касторки и одеколона и ежедневно тренируется на пиве, мечтая выпить пять литров микстуры залпом",
        "anchor": "Клопомор"
      },
      {
        "id": "reytuzov",
        "surname": "Рейтузов",
        "role": "прежний директор научно-теоретического заведения «Гусьлебедь»",
        "acts": false
      },
      {
        "id": "lezhachiy",
        "surname": "Лежачий",
        "role": "карьерист, начальник подотдела крыльев, ставший главой НТЗ «Гусьлебедь»",
        "acts": true,
        "action": "присваивает разработку крыльев Возможного ради карьеры, раздувает штат бесполезных отделов крыловедения и с позором лишается должности после провала стальной моторной модели",
        "anchor": "крыловеды-бионики"
      },
      {
        "id": "peremenny",
        "surname": "Переменный",
        "role": "высокопродуктивный поэт многотиражки, оформленный в штат крыловедом-испытателем",
        "acts": true,
        "action": "сочиняет хвалебные оды начальству и упадочную лирику, со страхом прыгает с семиметровой вышки в стальных крыльях с мотором и падает в солому, а после увольнения шефа пишет на него обличительные стихи",
        "anchor": "крыловедом-испытателем"
      },
      {
        "id": "striptizoyavlenskaya",
        "name": "Малина",
        "surname": "Стриптизоявленская",
        "patronymic": "Викторовна",
        "role": "молодая крыловедка-секретарша Лежачего",
        "acts": false
      },
      {
        "id": "ploshchitsyn",
        "name": "Виктуар",
        "surname": "Площицын",
        "role": "высокомерный сотрудник заведения, крыловед-эстетик",
        "acts": true,
        "action": "приезжает в Ямщиково за Возможным, убивает тростью его ручную сову на заборе, а на испытаниях ведет радиорепортаж с микрофоном во дворе",
        "anchor": "самшитовую"
      },
      {
        "id": "nesklonny",
        "surname": "Несклонный",
        "role": "известный авиаконструктор, назначенный новым руководителем заведения после краха Лежачего",
        "acts": true,
        "action": "извлекает из подвала подлинные крылья Возможного, лично испытывает их в полете во дворе, запускает в серийное производство и закрывает «Гусьлебедь» за ненадобностью",
        "anchor": "крылостроительный"
      },
      {
        "id": "anfisa",
        "name": "Анфиса",
        "role": "дочь Алексея Возможного и Кати",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Крылья только ангелам полагаются",
        "speakerId": "serafima",
        "aboutId": "vozmozhny"
      },
      {
        "quote": "Ну только тебя, старуха, здесь и не хватало",
        "speakerId": "vozmozhny"
      },
      {
        "quote": "Но если у тебя ничего не выйдет",
        "speakerId": "katya",
        "aboutId": "vozmozhny"
      },
      {
        "quote": "Не хочу на баловство ваше глядеть",
        "speakerId": "serafima",
        "aboutId": "vozmozhny"
      },
      {
        "quote": "У человека крыльев",
        "speakerId": "katya"
      },
      {
        "quote": "Не шибкая скорость. Вот у меня племянник мотоцикл \"ИЖ\" заимел",
        "speakerId": "celovalnikova"
      },
      {
        "quote": "Этот антиалкогольный ящик предназначен для хранения денег",
        "speakerId": "bryunet"
      },
      {
        "quote": "Неперегорающая вечная пробка!",
        "speakerId": "ryzhiy"
      },
      {
        "quote": "В первую очередь мне надо выковать научные кадры",
        "speakerId": "lezhachiy"
      },
      {
        "quote": "Это не к беде и не к радости",
        "speakerId": "vozmozhny"
      },
      {
        "quote": "Охотничий трофей! Ну и глушь здесь",
        "speakerId": "ploshchitsyn"
      },
      {
        "quote": "Я рад, что вернулся домой",
        "speakerId": "vozmozhny"
      }
    ],
    "hooks": [
      {
        "word": "крылизацию",
        "rare": true,
        "leadsTo": "vozmozhny"
      },
      {
        "word": "Сандестрома-младшего",
        "rare": true,
        "leadsTo": "vozmozhny"
      },
      {
        "word": "Омшары",
        "rare": true,
        "leadsTo": "vozmozhny"
      },
      {
        "word": "предзнание",
        "rare": true,
        "leadsTo": "vozmozhny"
      },
      {
        "word": "райзагс",
        "rare": true,
        "leadsTo": "vozmozhny"
      },
      {
        "word": "пуговицами-леденцами",
        "rare": true,
        "leadsTo": "katya"
      },
      {
        "word": "электронно-бионический",
        "rare": true,
        "leadsTo": "vozmozhny"
      },
      {
        "word": "яйценоскость",
        "rare": true,
        "leadsTo": "mogilan"
      },
      {
        "word": "заушательской",
        "rare": true,
        "leadsTo": "mogilan"
      },
      {
        "word": "изобретателей-переростков",
        "rare": true,
        "leadsTo": "bryunet"
      },
      {
        "word": "Мидол",
        "rare": true,
        "leadsTo": "starikan"
      },
      {
        "word": "Клопомор",
        "rare": true,
        "leadsTo": "starikan"
      },
      {
        "word": "Главпочтосвязьпроект",
        "rare": true,
        "leadsTo": "vozmozhny"
      },
      {
        "word": "Главспортснарядпроект",
        "rare": true,
        "leadsTo": "vozmozhny"
      },
      {
        "word": "Главлесопожар",
        "rare": true,
        "leadsTo": "vozmozhny"
      },
      {
        "word": "Каботажрейс",
        "rare": true,
        "leadsTo": "vozmozhny"
      },
      {
        "word": "Эталонизации",
        "rare": true,
        "leadsTo": "vozmozhny"
      },
      {
        "word": "ГУСЬЛЕБЕДЬ",
        "rare": true,
        "leadsTo": "lezhachiy"
      },
      {
        "word": "гусь-отделом",
        "rare": true,
        "leadsTo": "lezhachiy"
      },
      {
        "word": "Гусисты",
        "rare": true,
        "leadsTo": "lezhachiy"
      },
      {
        "word": "лебедистам",
        "rare": true,
        "leadsTo": "lezhachiy"
      },
      {
        "word": "крылостроители",
        "rare": true,
        "leadsTo": "vozmozhny"
      },
      {
        "word": "крыловеды-бионики",
        "rare": true,
        "leadsTo": "lezhachiy"
      },
      {
        "word": "крыловеды-антиаварийщики",
        "rare": true,
        "leadsTo": "lezhachiy"
      },
      {
        "word": "крыловедом-испытателем",
        "rare": true,
        "leadsTo": "peremenny"
      },
      {
        "word": "любовно-упадочную",
        "rare": true,
        "leadsTo": "peremenny"
      },
      {
        "word": "крылодельная",
        "rare": true,
        "leadsTo": "lezhachiy"
      },
      {
        "word": "бытпромобъединению",
        "rare": true,
        "leadsTo": "lezhachiy"
      },
      {
        "word": "Сеносолома",
        "rare": true,
        "leadsTo": "peremenny"
      },
      {
        "word": "крылостроительный",
        "rare": true,
        "leadsTo": "nesklonny"
      },
      {
        "word": "грузоподъем",
        "rare": true,
        "leadsTo": "celovalnikova"
      },
      {
        "word": "суперфосфат",
        "rare": true,
        "leadsTo": "mogilan"
      },
      {
        "word": "антиалкогольный",
        "rare": true,
        "leadsTo": "bryunet"
      },
      {
        "word": "Неперегорающая",
        "rare": true,
        "leadsTo": "ryzhiy"
      },
      {
        "word": "самшитовую",
        "rare": true,
        "leadsTo": "ploshchitsyn"
      }
    ],
    "relations": [
      {
        "fromId": "vozmozhny",
        "kind": "отец",
        "targetName": "Анфисой"
      },
      {
        "fromId": "peremenny",
        "kind": "приближенный поэт и испытатель крыльев",
        "targetName": "Лежачего"
      },
      {
        "fromId": "lezhachiy",
        "kind": "завистливый подчиненный и сменщик на посту директора",
        "targetName": "Рейтузова"
      }
    ],
    "situations": [
      {
        "id": "shefner_zapozdaly_strelok_s1",
        "text": "Сдавая выпускные экзамены в сельской школе, одаренный юноша берет вольную тему и находит доказательство считавшейся недоказуемой теоремы Сандестрома-младшего.",
        "anchor": "Сандестрома-младшего",
        "answerId": "vozmozhny"
      },
      {
        "id": "shefner_zapozdaly_strelok_s2",
        "text": "На торжественное испытание самодельных крыльев на деревенском выгоне молодая супруга мастера идет следом за ним в любимой клетчатой кофточке с пуговицами-леденцами.",
        "anchor": "пуговицами-леденцами",
        "answerId": "katya"
      },
      {
        "id": "shefner_zapozdaly_strelok_s3",
        "text": "Захмелевший деревенский столяр просит дать ему полетать на новых крыльях, но мастер отказывает, объясняя, что встроенный электронно-бионический тормоз не позволит взлететь нетрезвому человеку.",
        "anchor": "электронно-бионический",
        "answerId": "tabaneev"
      },
      {
        "id": "shefner_zapozdaly_strelok_s4",
        "text": "Присланный из города газетчик, недавно воспевавший в вакхических виршах яйценоскость гусей, публикует разгромный фельетон против антинаучных полетов сельского связиста.",
        "anchor": "яйценоскость",
        "answerId": "mogilan"
      },
      {
        "id": "shefner_zapozdaly_strelok_s5",
        "text": "Пожилой сосед по вагонному купе угощает попутчиков рецептом чудодейственного эликсира долголетия, куда наряду с керосином, уксусом и рыбьим жиром входит бытовой Клопомор.",
        "anchor": "Клопомор",
        "answerId": "starikan"
      },
      {
        "id": "shefner_zapozdaly_strelok_s6",
        "text": "Предприимчивый карьерист возглавляет научное заведение, разгоняет прежних спорщиков и создает целую сеть новых подразделений, где числятся даже крыловеды-бионики.",
        "anchor": "крыловеды-бионики",
        "answerId": "lezhachiy"
      },
      {
        "id": "shefner_zapozdaly_strelok_s7",
        "text": "Оформленный в штат крыловедом-испытателем плодовитый стихотворец стоит бледный на семиметровой вышке в позолоченных стальных доспехах с мотором и наотрез отказывается прыгать без соломы внизу.",
        "anchor": "крыловедом-испытателем",
        "answerId": "peremenny"
      },
      {
        "id": "shefner_zapozdaly_strelok_s8",
        "text": "Приехавший из столицы столичный эстет поджидает хозяина у машины и от скуки берет свою самшитовую трость, чтобы забить сидящую на заборе ручную сову.",
        "anchor": "самшитовую",
        "answerId": "ploshchitsyn"
      }
    ]
  },
  {
    "id": "shefner_kogda_ya_byl_rusalkoy",
    "author": "В. С. Шефнер",
    "title": "Когда я был русалкой",
    "file": "shefner_kogda_ya_byl_rusalkoy.txt",
    "displayName": "Когда я был русалкой.txt",
    "path": "shefner/shefner_kogda_ya_byl_rusalkoy.txt",
    "subdir": "Шефнер",
    "characters": [
      {
        "id": "vasya",
        "name": "Вася",
        "role": "рассказчик, студент технического вуза, непризнанный поэт, изобретатель и временный литконсультант",
        "acts": true,
        "action": "проектирует двухъярусную пишущую машинку для рук и ног, подменяет консультанта в редакции, пугает машинисток тренировкой пальцев ног и едва не тонет у лодочной станции",
        "anchor": "поэт-консультант"
      },
      {
        "id": "esminec",
        "name": "Эсминец",
        "role": "поэт-сатирик и литературный консультант полутехнического журнале",
        "acts": true,
        "action": "уезжает по горящей путевке в Ялту, временно оставляет Васю вести консультацию и вручает ему памятку об опасных графоманах с пометкой про одеколон",
        "anchor": "БЛАГОДЕТЕЛЯ"
      },
      {
        "id": "yura_ds",
        "name": "Юра",
        "role": "школьный друг рассказчика, студент-логик, подрабатывающий Дразнителем Собак и ночным сторожем",
        "acts": true,
        "action": "дразнит псов на тренировочной площадке Крестовского острова ради зарплаты и компенсаций за укусы, логически обосновывает существование русалок и спасает упавшего в реку Васю",
        "anchor": "дразнильный"
      },
      {
        "id": "tosya",
        "name": "Тося",
        "role": "возлюбленная Юры по прозвищу Хрупкая Блондинка, рыжая гражданка внушительного телосложения",
        "acts": true,
        "action": "укорачивает ватный халат Юры и кладет на него спать домашнюю кошку ради повышения числа собачьих укусов, а потом выходит замуж за доцента собаковедения, оставив себе накопленные деньги",
        "anchor": "капотике"
      },
      {
        "id": "sosedka",
        "role": "старушка соседка по квартире на Среднем проспекте",
        "acts": false
      },
      {
        "id": "redaktor",
        "role": "редактор полутехнического журнала",
        "acts": false
      },
      {
        "id": "avtor_s_bochkoy",
        "role": "толстый поэт-графоман, катающий с собой пустую железную бочку как трибуну",
        "acts": false
      },
      {
        "id": "docent",
        "role": "разведенный доцент собаковедения с отдельной квартирой и двумя патефонами",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Выходит, ты уже не работаешь дразнителем?",
        "speakerId": "vasya",
        "aboutId": "yura_ds"
      },
      {
        "quote": "Нет, дежурства на станции я буду совмещать с дразнительством.",
        "speakerId": "yura_ds"
      },
      {
        "quote": "Помни: поднявший утюг от утюга и погибнет!",
        "speakerId": "esminec",
        "aboutId": "vasya"
      },
      {
        "quote": "сказал я твердым голосом.",
        "speakerId": "vasya"
      },
      {
        "quote": "В прошлом году твой дразнильный халат был длиннее",
        "speakerId": "vasya",
        "aboutId": "yura_ds"
      },
      {
        "quote": "Именно неумение плавать повышает твои шансы стать наядой",
        "speakerId": "yura_ds",
        "aboutId": "vasya"
      },
      {
        "quote": "Но я не хочу переключаться на русалку!",
        "speakerId": "vasya"
      },
      {
        "quote": "грустно заявил ДС.",
        "speakerId": "yura_ds",
        "aboutId": "tosya"
      },
      {
        "quote": "Зато теперь твердо установлено, что я не русалка! Как это хорошо!",
        "speakerId": "vasya"
      }
    ],
    "hooks": [
      {
        "word": "дразнительством",
        "rare": true,
        "leadsTo": "yura_ds"
      },
      {
        "word": "дразнительный",
        "rare": true,
        "leadsTo": "yura_ds"
      },
      {
        "word": "литконсультанта",
        "rare": true,
        "leadsTo": "vasya"
      },
      {
        "word": "барсенала",
        "rare": true,
        "leadsTo": "vasya"
      },
      {
        "word": "Барсячье",
        "rare": true,
        "leadsTo": "vasya"
      },
      {
        "word": "поэт-консультант",
        "rare": true,
        "leadsTo": "vasya"
      },
      {
        "word": "дразнильный",
        "rare": true,
        "leadsTo": "yura_ds"
      },
      {
        "word": "утопаемости",
        "rare": true,
        "leadsTo": "yura_ds"
      },
      {
        "word": "гадюка-печаль",
        "rare": true,
        "leadsTo": "vasya"
      },
      {
        "word": "кассу-сторожку",
        "rare": true,
        "leadsTo": "vasya"
      },
      {
        "word": "БЛАГОДЕТЕЛЯ",
        "rare": true,
        "leadsTo": "esminec"
      },
      {
        "word": "капотике",
        "rare": true,
        "leadsTo": "tosya"
      },
      {
        "word": "собаковедения",
        "rare": true,
        "leadsTo": "tosya"
      },
      {
        "word": "псоведа",
        "rare": true,
        "leadsTo": "tosya"
      },
      {
        "word": "собакологии",
        "rare": true,
        "leadsTo": "tosya"
      },
      {
        "word": "Кок-русалка",
        "rare": true,
        "leadsTo": "vasya"
      },
      {
        "word": "биогенетического",
        "rare": true,
        "leadsTo": "yura_ds"
      },
      {
        "word": "мыловаренной",
        "rare": true,
        "leadsTo": "vasya"
      },
      {
        "word": "Собаковладельцы",
        "rare": true,
        "leadsTo": "yura_ds"
      },
      {
        "word": "джиу-джитсу",
        "rare": true,
        "leadsTo": "esminec"
      },
      {
        "word": "русалочий",
        "rare": true,
        "leadsTo": "vasya"
      },
      {
        "word": "нереиды",
        "rare": true,
        "leadsTo": "yura_ds"
      },
      {
        "word": "полязгивать",
        "rare": true,
        "leadsTo": "vasya"
      }
    ],
    "relations": [
      {
        "fromId": "vasya",
        "kind": "временный сменщик на посту консультанта в редакции",
        "targetName": "Эсминец"
      }
    ],
    "situations": [
      {
        "id": "shefner_kogda_ya_byl_rusalkoy_s1",
        "text": "Толстый посетитель редакции слезает с пустой железной бочки и вручает молодому сотруднику хвалебный экспромт, где величает его как гениальный поэт-консультант и сравнивает с русалкой.",
        "anchor": "поэт-консультант",
        "answerId": "vasya"
      },
      {
        "id": "shefner_kogda_ya_byl_rusalkoy_s2",
        "text": "Отдыхающий в Ялте литератор принимает тревожный телеграфный запрос о приметах опасного графомана за интригу и присылает гневную депешу со словом БЛАГОДЕТЕЛЯ и восточной притчей о змее.",
        "anchor": "БЛАГОДЕТЕЛЯ",
        "answerId": "esminec"
      },
      {
        "id": "shefner_kogda_ya_byl_rusalkoy_s3",
        "text": "Придя на лодочный плот после смены на собачьем полигоне и смазывая укусы йодом, находчивый студент объясняет приятелю, зачем его невеста специально укоротила ему дразнильный халат.",
        "anchor": "дразнильный",
        "answerId": "yura_ds"
      },
      {
        "id": "shefner_kogda_ya_byl_rusalkoy_s4",
        "text": "Предприимчивая девица выдает ухажеру для работы с собаками легкую домашнюю одежду, и пока бедняга ходит на площадку в сатиновом капотике, сама она увлекается маститым ученым с двумя патефонами.",
        "anchor": "капотике",
        "answerId": "tosya"
      },
      {
        "id": "shefner_kogda_ya_byl_rusalkoy_s5",
        "text": "Начитанный логик невозмутимо доказывает ночному напарнику на бону, что отсутствие навыка плавания заметно расширяет шансы человека в плане утопаемости и последующего превращения в наяду.",
        "anchor": "утопаемости",
        "answerId": "yura_ds"
      },
      {
        "id": "shefner_kogda_ya_byl_rusalkoy_s6",
        "text": "Желая утешить брошенного невестой товарища в ветреный вечер на качающемся плоту, самодеятельный стихотворец декламирует трагические строки про помятые градом гладиолусы и умершую собаку.",
        "anchor": "утешить",
        "answerId": "vasya"
      }
    ]
  },
  {
    "id": "shefner_kurfyurst_kurlyandii",
    "author": "В. С. Шефнер",
    "title": "Курфюрст Курляндии",
    "file": "shefner_kurfyurst_kurlyandii.txt",
    "displayName": "Курфюрст Курляндии.txt",
    "path": "shefner/shefner_kurfyurst_kurlyandii.txt",
    "subdir": "Шефнер",
    "characters": [
      {
        "id": "neparny",
        "name": "Николай",
        "surname": "Непарный",
        "patronymic": "Дормидонтович",
        "role": "ученый-самоучка и куровод, одержимый идеей выведения породы четвероногих кур",
        "acts": true,
        "action": "всю жизнь разводит кур в городских квартирах и на даче в Нехвойном, облучает три уцелевших куриных яйца у пришельцев с планеты Янгез, но впадает в отчаяние, когда все три четвероногих цыпленка оказываются курочками",
        "anchor": "четвероногости"
      },
      {
        "id": "inspektor",
        "role": "рассказчик, пенсионер, бывший инспектор по учету городских домашних животных",
        "acts": false
      },
      {
        "id": "portmonetova",
        "surname": "Портмонетова",
        "role": "прижимистая дачевладелица в поселке Нехвойное, хозяйка сарайчика с отсеками для дачников",
        "acts": true,
        "action": "сдает дачникам каждый уголок вплоть до сарайчика и колодца и собирает соседей, чтобы засекретить высадку пришельцев у Нюшиной горки ради сохранения дачных доходов",
        "anchor": "дачевладелицей"
      },
      {
        "id": "koshelkov",
        "surname": "Кошельков",
        "role": "сосед Портмонетовой, дачевладелец в поселке Нехвойное",
        "acts": true,
        "action": "рассказывает сон о торгующих черной икрой русалках и уговаривает соседей не сообщать милиции и дачникам о приземлении инопланетян",
        "anchor": "марсанцы"
      },
      {
        "id": "lyuska",
        "name": "Люська",
        "role": "внучка-дошкольница Портмонетовой",
        "acts": true,
        "action": "приносит с лесной поляны у Нюшиной горки исполинский подснежник, подаренный ей пришельцами, и получает обещание большого торта за молчание",
        "anchor": "внучка-дошкольница"
      },
      {
        "id": "kostya",
        "name": "Костя",
        "surname": "Отпузов",
        "role": "двенадцатилетний мальчик из Нехвойного, любитель научной фантастики",
        "acts": true,
        "action": "обнаруживает лагерь пришельцев у Нюшиной горки и научно доказывает взрослым дачевладельцам, что гости прилетели с Марса",
        "anchor": "околосолнечной"
      },
      {
        "id": "navuhodonosor",
        "name": "Навуходоносор",
        "role": "кот Непарного, доставшийся ему в наследство от покойной сестры",
        "acts": true,
        "action": "ежедневно таскает у хозяина цыплят, ездит в кошелке в лагерь инопланетян, но панически пугается вылупившихся четвероногих курочек",
        "anchor": "поворовывает"
      },
      {
        "id": "shvarc",
        "name": "Евгений",
        "surname": "Шварц",
        "role": "писатель, упомянутый Непарным в речи перед инопланетянами",
        "acts": false
      },
      {
        "id": "rukovoditel_yangeza",
        "role": "руководитель инопланетной экспедиции с планеты Янгез",
        "acts": false
      },
      {
        "id": "specialistka_yangeza",
        "role": "инопланетянка-специалистка по генетической переподготовке",
        "acts": false
      },
      {
        "id": "vdova_neparnogo",
        "role": "бывшая жена и законная вдова Непарного, унаследовавшая дачу",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Бабушка, смотри, какой цветок мне иностранцы подарили!",
        "speakerId": "lyuska",
        "aboutId": "portmonetova"
      },
      {
        "quote": "Да не иностранцы, это все Люська напутала",
        "speakerId": "kostya",
        "aboutId": "lyuska"
      },
      {
        "quote": "Бог мой, только марсианцев нам не хватало!",
        "speakerId": "portmonetova"
      },
      {
        "quote": "Упаси бог! Никакие власти в это дело вмешивать не надо",
        "speakerId": "koshelkov"
      },
      {
        "quote": "Вот кого мы должны отнести инопланетникам",
        "speakerId": "neparny",
        "aboutId": "navuhodonosor"
      },
      {
        "quote": "Значит, вы владеете тайной передвижки генов!",
        "speakerId": "neparny"
      },
      {
        "quote": "Мне не хотелось бы иметь золотую статую",
        "speakerId": "neparny"
      },
      {
        "quote": "Идите посмотреть на четвероногого",
        "speakerId": "neparny"
      },
      {
        "quote": "Курочка! Четвероногая курочка!",
        "speakerId": "neparny"
      }
    ],
    "hooks": [
      {
        "word": "Нехвойное",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "сопланетники",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "Дормидонтовича",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "куроводства",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "двуногости",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "четвероногости",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "нехвойнинские",
        "rare": true,
        "leadsTo": "portmonetova"
      },
      {
        "word": "дачевладелицей",
        "rare": true,
        "leadsTo": "portmonetova"
      },
      {
        "word": "внучка-дошкольница",
        "rare": true,
        "leadsTo": "lyuska"
      },
      {
        "word": "инопланетчики",
        "rare": true,
        "leadsTo": "kostya"
      },
      {
        "word": "марсианцев",
        "rare": true,
        "leadsTo": "portmonetova"
      },
      {
        "word": "марсанцы",
        "rare": true,
        "leadsTo": "koshelkov"
      },
      {
        "word": "околосолнечной",
        "rare": true,
        "leadsTo": "kostya"
      },
      {
        "word": "гомоидный",
        "rare": true,
        "leadsTo": "kostya"
      },
      {
        "word": "КУРФЮРСТУ",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "КУРОВОДСТВОМ",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "Янгез",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "поворовывает",
        "rare": true,
        "leadsTo": "navuhodonosor"
      },
      {
        "word": "плазмопатроне",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "алюмогликогена",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "дефрижераторов",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "субстанционно-мутационной",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "весе-метрическая",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "пищепродуктами",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "Рыбки-лилипутки",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "кванте-лимитрофного",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "демасштабизатора",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "масштабизатора",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "головастиками",
        "rare": true,
        "leadsTo": "neparny"
      },
      {
        "word": "конвергенции",
        "rare": true,
        "leadsTo": "kostya"
      },
      {
        "word": "кильватерным",
        "rare": true,
        "leadsTo": "neparny"
      }
    ],
    "relations": [
      {
        "fromId": "lyuska",
        "kind": "маленькая внучка",
        "targetName": "Портмонетовой"
      },
      {
        "fromId": "navuhodonosor",
        "kind": "прожорливый домашний кот",
        "targetName": "Непарного"
      },
      {
        "fromId": "kostya",
        "kind": "приятель по прогулке за цветами к горке",
        "targetName": "Люська"
      },
      {
        "fromId": "portmonetova",
        "kind": "соседка по дачному поселку, истолковавшая вещий сон",
        "targetName": "Кошельков"
      }
    ],
    "situations": [
      {
        "id": "shefner_kurfyurst_kurlyandii_s1",
        "text": "Стремясь личным примером подтолкнуть домашнюю птицу к перестройке генов в сторону четвероногости, самоотверженный селекционер надевает галоши на руки и ноги и расхаживает по двору на четвереньках.",
        "anchor": "четвероногости",
        "answerId": "neparny"
      },
      {
        "id": "shefner_kurfyurst_kurlyandii_s2",
        "text": "Узнав от соседских детей о снижении космических гостей у леса, предприимчивая хозяйка пугается, что пришельцы распугают жильцов, и созывает соседей, будучи расчетливой дачевладелицей.",
        "anchor": "дачевладелицей",
        "answerId": "portmonetova"
      },
      {
        "id": "shefner_kurfyurst_kurlyandii_s3",
        "text": "Тревожась за покой будущих съемщиков жилья, суеверный сосед со страхом повторяет просторечное словечко марсанцы и требует засекретить лесное происшествие от районных властей.",
        "anchor": "марсанцы",
        "answerId": "koshelkov"
      },
      {
        "id": "shefner_kurfyurst_kurlyandii_s4",
        "text": "Начитанный двенадцатилетний любитель фантастики уверенно объясняет взрослым, что приземлившиеся у горки существа являются представителями околосолнечной цивилизации с четвертой планеты.",
        "anchor": "околосолнечной",
        "answerId": "kostya"
      },
      {
        "id": "shefner_kurfyurst_kurlyandii_s5",
        "text": "Прибежавшая с лесной прогулки внучка-дошкольница хвастается перед бабушкой огромным подснежником, который ей вручили на полянке незнакомые приезжие.",
        "anchor": "внучка-дошкольница",
        "answerId": "lyuska"
      },
      {
        "id": "shefner_kurfyurst_kurlyandii_s6",
        "text": "Желая укрепить межпланетную дружбу, хозяин приносит в кошелке отяжелевшего от сытости питомца и честно предупреждает гостей из космоса, что зверь регулярно поворовывает у него цыплят.",
        "anchor": "поворовывает",
        "answerId": "navuhodonosor"
      },
      {
        "id": "shefner_kurfyurst_kurlyandii_s7",
        "text": "Увидев на поляне крошечный хлебец и крохотных рыбок, земной ученый во время трапезы расспрашивает гостей о чудесном увеличении еды и выпрашивает помощь их масштабизатора, чтобы превратить свою глиняную фигурку в двухметровый памятник.",
        "anchor": "масштабизатора",
        "answerId": "neparny"
      }
    ]
  },
  {
    "id": "shefner_kruglaya_tayna",
    "author": "В. С. Шефнер",
    "title": "Круглая тайна",
    "file": "shefner_kruglaya_tayna.txt",
    "displayName": "Круглая тайна.txt",
    "path": "shefner/shefner_kruglaya_tayna.txt",
    "subdir": "Шефнер",
    "characters": [
      {
        "id": "yuriy",
        "name": "Юрий",
        "surname": "Лесовалов",
        "role": "неудачливый молодой журналист под псевдонимом Анаконда, ставший затем кочегаром",
        "acts": true,
        "action": "присваивает найденные в лесу десять тысяч рублей, попадает под неотступную опеку инопланетного шара и освобождается от него, когда жертвует накопленные с женой деньги погорелице",
        "anchor": "возвращальческой"
      },
      {
        "id": "storozh_lesovalov",
        "surname": "Лесовалов",
        "role": "угрюмый старик, ночной сторож ленинградского клуба и однофамилец Юрия",
        "acts": true,
        "action": "находит в кинозале забытый кассиром портфель с десятью тысячами рублей, допивает остатки водки из стоявшей рядом бутылки, а деньги утром честно сдает в отделение Госбанка",
        "anchor": "Гнездово"
      },
      {
        "id": "perichko",
        "surname": "Перичко",
        "role": "кассир клуба, забывший в кинозале портфель с зарплатой",
        "acts": false
      },
      {
        "id": "baksheeva",
        "surname": "Бакшеевой",
        "role": "делопроизводитель клуба, написавшая письмо в редакцию",
        "acts": false
      },
      {
        "id": "saveykov",
        "surname": "Савейков",
        "role": "заведующий отделом в редакции газеты",
        "acts": true,
        "action": "отправляет Юрия написать очерк о честном стороже-однофамильце, а затем бракует его фальшивую рукопись",
        "anchor": "красивостей"
      },
      {
        "id": "lyudka",
        "name": "Людка",
        "role": "ленивая уборщица кинозала в клубе",
        "acts": false
      },
      {
        "id": "shvens",
        "name": "Константин",
        "role": "разумный неземной шар ШВЭНС, ведущий этико-психологическое наблюдение за Юрием",
        "acts": true,
        "action": "неотступно следует за присвоившим деньги Юрием сквозь любые преграды, оберегает его жизнь и покидает Землю, убедившись в бескорыстии героя и его жены",
        "anchor": "экстерриториальный"
      },
      {
        "id": "vavik",
        "name": "Вавилон",
        "patronymic": "Викторович",
        "role": "пожилой сосед Юрия по коммунальной квартире, любитель наблюдать в оптику за окнами женского общежития",
        "acts": true
      },
      {
        "id": "drevesny",
        "name": "Толик",
        "surname": "Древесного",
        "role": "бывший одноклассник Юрия, опустившийся стихотворец и сдаватель пустых бутылок",
        "acts": true,
        "action": "окликает Юрия в кафе громкими стихами о своей уволенной судьбе и затаскивает его на пьянку к себе домой",
        "anchor": "винтреста"
      },
      {
        "id": "tusya",
        "name": "Тусей",
        "role": "жена Толика Древесного",
        "acts": false
      },
      {
        "id": "kira",
        "name": "Кира",
        "role": "высокомерная приятельница Юрия, лаборантка биологического института и дочь профессора",
        "acts": true,
        "action": "холодно встречает Юрия на даче, заставляет его копать яму для заборного столба и навсегда порывает с ним, узнав историю про деньги и висящий в воздухе шар",
        "anchor": "гальванотерапии"
      },
      {
        "id": "rassvetov",
        "surname": "Рассветов",
        "role": "научный руководитель института необъясненных явлений природы НИИНЯП",
        "acts": true,
        "action": "исследует шар в лаборатории в течение недели, выдает учетную карточку объекта ШВЭНС, сжигает в опыте трехрублевку и разъясняет Юрию юридическую и нравственную суть контакта",
        "anchor": "НИИНЯПа"
      },
      {
        "id": "tanya",
        "name": "Таня",
        "role": "скромная студентка санитарно-экономического техникума из общежития напротив, ставшая женой Юрия",
        "acts": true,
        "action": "знакомится с измученным Юрием в сквере, разделяет с ним тяготы соседства с шаром, помогает копить деньги для возврата долга и уговаривает помочь пострадавшей от пожара тетке",
        "anchor": "Леонковалла"
      },
      {
        "id": "tetya_varya",
        "name": "Вари",
        "role": "живущая в Пскове тетя Тани, вырастившая племянницу",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Только не Лесовалов о Лесовалове, а Анаконда о Лесовалове",
        "speakerId": "yuriy",
        "aboutId": "storozh_lesovalov"
      },
      {
        "quote": "Зачем же змеей себя прозывать?",
        "speakerId": "storozh_lesovalov",
        "aboutId": "yuriy"
      },
      {
        "quote": "Вавилон Викторович! Я считаю аморальным подглядывать за девушками!",
        "speakerId": "yuriy",
        "aboutId": "vavik"
      },
      {
        "quote": "Зазнался, Юрка, не узнаешь школьного товарища!",
        "speakerId": "drevesny",
        "aboutId": "yuriy"
      },
      {
        "quote": "Много фальши и ложных красивостей. Не ладится у вас дело.",
        "speakerId": "saveykov",
        "aboutId": "storozh_lesovalov"
      },
      {
        "quote": "Тяжеленный какой! И холодный как лягушка. Откуда это у тебя?",
        "speakerId": "kira",
        "aboutId": "shvens"
      },
      {
        "quote": "Перестраховщики с Венеры",
        "speakerId": "rassvetov"
      },
      {
        "quote": "Уважаемый ШВЭНС, скажите, пожалуйста, как вы добыли десять тысяч?",
        "speakerId": "rassvetov",
        "aboutId": "shvens"
      },
      {
        "quote": "Но почему это я вдруг Леонковалло? Это ведь композитор такой",
        "speakerId": "tanya"
      },
      {
        "quote": "Очень даже ясно, что надо предпринять. Надо честным трудом заработать",
        "speakerId": "tanya",
        "aboutId": "yuriy"
      },
      {
        "quote": "Так ведь сберкасса открывается только в одиннадцать.",
        "speakerId": "yuriy"
      }
    ],
    "hooks": [
      {
        "word": "возвращатель",
        "rare": true,
        "leadsTo": "yuriy"
      },
      {
        "word": "Гнездово",
        "rare": true,
        "leadsTo": "storozh_lesovalov"
      },
      {
        "word": "санитарно-экономического",
        "rare": true,
        "leadsTo": "tanya"
      },
      {
        "word": "четырехкоечных",
        "rare": true,
        "leadsTo": "vavik"
      },
      {
        "word": "Леонковалла",
        "rare": true,
        "leadsTo": "tanya"
      },
      {
        "word": "винтреста",
        "rare": true,
        "leadsTo": "drevesny"
      },
      {
        "word": "ВОЗВРАЩАЛЕЦ",
        "rare": true,
        "leadsTo": "yuriy"
      },
      {
        "word": "возвращальческой",
        "rare": true,
        "leadsTo": "yuriy"
      },
      {
        "word": "очеркишко",
        "rare": true,
        "leadsTo": "yuriy"
      },
      {
        "word": "НИИНЯП",
        "rare": true,
        "leadsTo": "rassvetov"
      },
      {
        "word": "НИИНЯПа",
        "rare": true,
        "leadsTo": "rassvetov"
      },
      {
        "word": "биоэлектронное",
        "rare": true,
        "leadsTo": "rassvetov"
      },
      {
        "word": "сконтактовался",
        "rare": true,
        "leadsTo": "rassvetov"
      },
      {
        "word": "ШВЭНС",
        "rare": true,
        "leadsTo": "shvens"
      },
      {
        "word": "ШВЭНСа",
        "rare": true,
        "leadsTo": "shvens"
      },
      {
        "word": "всепроникающий",
        "rare": true,
        "leadsTo": "shvens"
      },
      {
        "word": "экстерриториальный",
        "rare": true,
        "leadsTo": "shvens"
      },
      {
        "word": "Каргера",
        "rare": true,
        "leadsTo": "shvens"
      },
      {
        "word": "гальванотерапии",
        "rare": true,
        "leadsTo": "kira"
      },
      {
        "word": "провентилирован",
        "rare": true,
        "leadsTo": "yuriy"
      },
      {
        "word": "пятидесятирублевок",
        "rare": true,
        "leadsTo": "yuriy"
      },
      {
        "word": "брандспойта",
        "rare": true,
        "leadsTo": "shvens"
      },
      {
        "word": "дублонов",
        "rare": true,
        "leadsTo": "vavik"
      },
      {
        "word": "зубоврачебное",
        "rare": true,
        "leadsTo": "vavik"
      },
      {
        "word": "красивостей",
        "rare": true,
        "leadsTo": "saveykov"
      },
      {
        "word": "крохоборами",
        "rare": true,
        "leadsTo": "yuriy"
      },
      {
        "word": "сквалыгами",
        "rare": true,
        "leadsTo": "yuriy"
      }
    ],
    "relations": [
      {
        "fromId": "kira",
        "kind": "бывшая возлюбленная, разорвавшая отношения на даче",
        "targetName": "Анаконда"
      }
    ],
    "situations": [
      {
        "id": "shefner_kruglaya_tayna_s1",
        "text": "Исцелившись от утреннего недуга загадочным питьем из мензурки, начинающий журналист сочиняет высокопарный очерк о музыкальном старике и его благородной возвращальческой деятельности.",
        "anchor": "возвращальческой",
        "answerId": "yuriy"
      },
      {
        "id": "shefner_kruglaya_tayna_s2",
        "text": "Узнав в клубе, что нашедший крупную сумму ночной сторож взял отпуск и уехал к родне в деревню Гнездово, корреспондент отправляется туда на автобусе брать интервью.",
        "anchor": "Гнездово",
        "answerId": "storozh_lesovalov"
      },
      {
        "id": "shefner_kruglaya_tayna_s3",
        "text": "Опустившийся школьный приятель с сеткой пустых бутылок громко декламирует в кафе четверостишие о том, как его выгнали со службы из управления винтреста.",
        "anchor": "винтреста",
        "answerId": "drevesny"
      },
      {
        "id": "shefner_kruglaya_tayna_s4",
        "text": "Избалованная генеральским достатком дочь видного профессора гальванотерапии прохладно принимает гостя на даче, отвергает купленный в подарок джемпер и отправляет копать яму под столб.",
        "anchor": "гальванотерапии",
        "answerId": "kira"
      },
      {
        "id": "shefner_kruglaya_tayna_s5",
        "text": "В кабинете научного руководителя НИИНЯПа испуганная шестиногая биоэлектронная такса с Венеры с воплем убегает прочь при появлении зависшего в воздухе темного шара.",
        "anchor": "НИИНЯПа",
        "answerId": "rassvetov"
      },
      {
        "id": "shefner_kruglaya_tayna_s6",
        "text": "На скромно живущих молодоженов косятся сослуживцы, считая их жадными сквалыгами, хотя супруги во всем себе отказывают ради возвращения десятитысячного долга, но в итоге отдают сбережения погорелице из Пскова.",
        "anchor": "сквалыгами",
        "answerId": "tanya"
      }
    ]
  },
  {
    "id": "shefner_otmetatel_nevzgod",
    "author": "В. С. Шефнер",
    "title": "Отметатель невзгод",
    "file": "shefner_otmetatel_nevzgod.txt",
    "displayName": "Отметатель невзгод.txt",
    "path": "shefner/shefner_otmetatel_nevzgod.txt",
    "subdir": "Шефнер",
    "characters": [
      {
        "id": "shampinyon",
        "name": "Шампиньон",
        "role": "рассказчик, сотрудник Отдела Охлаждения НИИ и конструктор противосолнечных зонтиков для северных оленей",
        "acts": true,
        "action": "снимает на лето неудобное бунгало в Хворостове, безуспешно воюет с хозяином дачи и его защитной Трубой, а в конце отпуска гордо возвращает выданную хозяином денежную премию",
        "anchor": "зонтифицированием"
      },
      {
        "id": "valentina",
        "name": "Валентина",
        "role": "жена рассказчика",
        "acts": true,
        "action": "уезжает летом в командировку, поручает мужу самому найти дачу, отдает ключи от квартиры своей матери и спустя годы отправляет мужа в школу объясняться из-за битых сыном стекол",
        "anchor": "Кустанай"
      },
      {
        "id": "teshcha_tt",
        "role": "теща рассказчика по прозвищу Типичная Теща",
        "acts": false
      },
      {
        "id": "vitya_pozharny",
        "name": "Вити",
        "role": "девятилетний мальчик, юный фанатик борьбы с огнем по прозвищу Противопожарный ребенок",
        "acts": true,
        "action": "обличает курящих в электричке и у дачевладельцев, а ночью поджигает штабель хозяйских дров у сарая, чтобы проверить оперативность местной пожарной команды",
        "anchor": "Противопожарного"
      },
      {
        "id": "poet_recidivist",
        "surname": "Прометейский",
        "role": "школьный друг рассказчика, живущий в Твордоме стихотворец по прозвищу Поэт-Рецидивист",
        "acts": true,
        "action": "помогает приятелю снять бунгало в Хворостове благодаря бурным экспромтам о его пороках, но позже предлагает другу спать лишь на прикроватном коврике под угрозой быть растоптанным",
        "anchor": "сморчковитостью"
      },
      {
        "id": "bogdyhanov",
        "surname": "Богдыханов",
        "role": "прижимистый владелец двухэтажной дачи с застекленной башенкой в Хворостове",
        "acts": true,
        "action": "заселяет каждый угол дома и сараев дачниками, предлагает рассказчику спать калачиком на круглой скамье в башенке и прогоняет его как курильщика",
        "anchor": "Богдыхановская"
      },
      {
        "id": "krysanida",
        "name": "Крысанида",
        "patronymic": "Михайловна",
        "role": "супруга Богдыханова, хозяйка переполненной дачи",
        "acts": true,
        "action": "присваивает жильцам обидные прозвища, окрестив рассказчика Хмурым Сморчком, и ставит в пример покойного дачника, уплатившего за два месяца вперед",
        "anchor": "Крысанидушка"
      },
      {
        "id": "razvodyashchiy",
        "name": "Валериан",
        "surname": "Разводящий",
        "patronymic": "Тимофеевич",
        "role": "одноглазый пенсионер-изобретатель и цветовод в Хворостове, создатель агрегата Отметатель Невзгод",
        "acts": true,
        "action": "перерабатывает направленные на него проклятия, покушения и удары стихии в удобрительную муку для цветов, но впоследствии сам разбивает свой прибор кувалдой, поняв, что отсутствие бед не дает счастья",
        "anchor": "Бедоотвод"
      },
      {
        "id": "marina",
        "name": "Марина",
        "role": "миловидная дачница-блондинка с татуировкой на плече, прозванная рассказчиком Субмариной",
        "acts": true,
        "action": "знакомится с рассказчиком в заливе, приходит к нему на скромное угощение квасом, разбивает бутылку о его голову, приняв действие Трубы за гипноз, а затем становится его подругой по несчастью",
        "anchor": "квасопитие"
      },
      {
        "id": "vasinskiy",
        "surname": "Васинский",
        "role": "сослуживец рассказчика по Отделу Охлаждения НИИ, потомственный холостяк и хладмейстер",
        "acts": true,
        "action": "советует ехать отдыхать в Хворостово, а в институте по распоряжению нового директора держит книги Мопассана вверх ногами и считает в них буквы для тренировки перед подсчетом оленей",
        "anchor": "хладмейстером"
      },
      {
        "id": "lyudochka",
        "name": "Людочка",
        "role": "кассирша в институте рассказчика",
        "acts": false
      },
      {
        "id": "dusya",
        "name": "Дуся",
        "role": "библиотекарша в НИИ рассказчика",
        "acts": true,
        "action": "сообщает у пустых стеллажей, что собрание сочинений Толстого считает лично директор, а стихи считать не велено из-за коротких строчек",
        "anchor": "Боборыкина"
      },
      {
        "id": "tamara_schetovod",
        "name": "Тамаре",
        "role": "миловидная счетоводочка в бухгалтерии НИИ",
        "acts": false
      },
      {
        "id": "andrey_brat",
        "name": "Андрей",
        "role": "двоюродный брат Валериана Тимофеевича, студент-филолог",
        "acts": false
      },
      {
        "id": "vasya_syn",
        "name": "Вася",
        "role": "третьеклассник, сын рассказчика и Валентины",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "носитель пожарной опасности!",
        "speakerId": "vitya_pozharny",
        "aboutId": "shampinyon"
      },
      {
        "quote": "Помнишь, Крысанидушка, у нас в запрошлом году Хороший веранду снял?..",
        "speakerId": "bogdyhanov",
        "aboutId": "krysanida"
      },
      {
        "quote": "Мне святого дачника не надо! Мне грешный нужен!",
        "speakerId": "razvodyashchiy"
      },
      {
        "quote": "Пантокрин Тимофеевич! Какая подлость! В бунгало полно тараканов!",
        "speakerId": "shampinyon",
        "aboutId": "razvodyashchiy"
      },
      {
        "quote": "Переведите нежное пламя на хозрасчет, товарищ Сморчок!",
        "speakerId": "razvodyashchiy",
        "aboutId": "shampinyon"
      },
      {
        "quote": "Но при чем здесь квас?!",
        "speakerId": "marina"
      },
      {
        "quote": "читаю Мопассана, я его считаю. Подсчитываю буквы.",
        "speakerId": "vasinskiy"
      },
      {
        "quote": "Дусенька, выдайте мне полное собрание сочинений Льва Толстого!",
        "speakerId": "shampinyon",
        "aboutId": "dusya"
      },
      {
        "quote": "Считать стихи директор не рекомендует",
        "speakerId": "dusya"
      },
      {
        "quote": "Не она, а он, - спокойно поправил меня Разводящий.",
        "speakerId": "razvodyashchiy"
      },
      {
        "quote": "Бедоотвода моего уже семь лет не существует",
        "speakerId": "razvodyashchiy"
      }
    ],
    "hooks": [
      {
        "word": "хладмейстера",
        "rare": true,
        "leadsTo": "vasinskiy"
      },
      {
        "word": "хладмейстером",
        "rare": true,
        "leadsTo": "vasinskiy"
      },
      {
        "word": "Хворостово",
        "rare": true,
        "leadsTo": "shampinyon"
      },
      {
        "word": "Неоягель",
        "rare": true,
        "leadsTo": "shampinyon"
      },
      {
        "word": "неоягелем",
        "rare": true,
        "leadsTo": "shampinyon"
      },
      {
        "word": "Поэт-Рецидивист",
        "rare": true,
        "leadsTo": "poet_recidivist"
      },
      {
        "word": "Твордом",
        "rare": true,
        "leadsTo": "poet_recidivist"
      },
      {
        "word": "Богдыхановская",
        "rare": true,
        "leadsTo": "bogdyhanov"
      },
      {
        "word": "Крысанида",
        "rare": true,
        "leadsTo": "krysanida"
      },
      {
        "word": "Крысанидушка",
        "rare": true,
        "leadsTo": "krysanida"
      },
      {
        "word": "сморчковостью",
        "rare": true,
        "leadsTo": "poet_recidivist"
      },
      {
        "word": "сморчковитостью",
        "rare": true,
        "leadsTo": "poet_recidivist"
      },
      {
        "word": "шарнирно-консольного",
        "rare": true,
        "leadsTo": "razvodyashchiy"
      },
      {
        "word": "поливариантность",
        "rare": true,
        "leadsTo": "shampinyon"
      },
      {
        "word": "Пантокрин",
        "rare": true,
        "leadsTo": "shampinyon"
      },
      {
        "word": "Бороментол",
        "rare": true,
        "leadsTo": "shampinyon"
      },
      {
        "word": "Шампиньончик",
        "rare": true,
        "leadsTo": "marina"
      },
      {
        "word": "лживописцы",
        "rare": true,
        "leadsTo": "marina"
      },
      {
        "word": "квасопитие",
        "rare": true,
        "leadsTo": "marina"
      },
      {
        "word": "Шампиньонище",
        "rare": true,
        "leadsTo": "marina"
      },
      {
        "word": "разгипнотизируешь",
        "rare": true,
        "leadsTo": "marina"
      },
      {
        "word": "ягельмейстера",
        "rare": true,
        "leadsTo": "poet_recidivist"
      },
      {
        "word": "Бедоотвод",
        "rare": true,
        "leadsTo": "razvodyashchiy"
      },
      {
        "word": "кошачье-попугайское",
        "rare": true,
        "leadsTo": "razvodyashchiy"
      },
      {
        "word": "Декамевит",
        "rare": true,
        "leadsTo": "shampinyon"
      },
      {
        "word": "Шампиньонович",
        "rare": true,
        "leadsTo": "razvodyashchiy"
      },
      {
        "word": "зонтифицированием",
        "rare": true,
        "leadsTo": "shampinyon"
      },
      {
        "word": "предуведомляет",
        "rare": true,
        "leadsTo": "shampinyon"
      },
      {
        "word": "Кустанай",
        "rare": true,
        "leadsTo": "valentina"
      },
      {
        "word": "Противопожарного",
        "rare": true,
        "leadsTo": "vitya_pozharny"
      },
      {
        "word": "градобития",
        "rare": true,
        "leadsTo": "shampinyon"
      },
      {
        "word": "Боборыкина",
        "rare": true,
        "leadsTo": "dusya"
      }
    ],
    "relations": [
      {
        "fromId": "krysanida",
        "kind": "предприимчивая супруга дачевладельца",
        "targetName": "Богдыханов"
      },
      {
        "fromId": "marina",
        "kind": "пляжная знакомая и гостья на дачном пикнике с квасом",
        "targetName": "Шампиньоном"
      }
    ],
    "situations": [
      {
        "id": "shefner_otmetatel_nevzgod_s1",
        "text": "Спустя одиннадцать лет после памятного дачного лета постаревший изобретатель окликает на улице бывшего постояльца и с улыбкой интересуется успехами в работе над зонтифицированием северных оленей.",
        "anchor": "зонтифицированием",
        "answerId": "shampinyon"
      },
      {
        "id": "shefner_otmetatel_nevzgod_s2",
        "text": "Обученный с пеленок борьбе с огнем школьник устраивает ночью поджог дров у сарая на территории богдыхановского участка, проявив на деле рвение Противопожарного активиста ради проверки бдительности команды.",
        "anchor": "Противопожарного",
        "answerId": "vitya_pozharny"
      },
      {
        "id": "shefner_otmetatel_nevzgod_s3",
        "text": "Расчетливая дачная хозяйка бесцеремонно обсуждает при госте перестановку жильцов по подвалам и верандам, а муж ласково величает ее Крысанидушка, вспоминая безропотно умершего постояльца.",
        "anchor": "Крысанидушка",
        "answerId": "krysanida"
      },
      {
        "id": "shefner_otmetatel_nevzgod_s4",
        "text": "Преследуемый с детского сада нелепыми травмами и неудачами инженер решает сконструировать защитный Бедоотвод, а выйдя на пенсию, собирает установку, превращающую чужую злобу в цветочное удобрение.",
        "anchor": "Бедоотвод",
        "answerId": "razvodyashchiy"
      },
      {
        "id": "shefner_otmetatel_nevzgod_s5",
        "text": "Придя в полдень в шляпе сомбреро на скромное дачное квасопитие под деревом, обидчивая блондинка не может сорвать цветок с грядки и в гневе разбивает бутылку о голову кавалера.",
        "anchor": "квасопитие",
        "answerId": "marina"
      },
      {
        "id": "shefner_otmetatel_nevzgod_s6",
        "text": "Заглянув во время отпуска в свой отдел, удивленный изобретатель застает за столом коллегу, который сидит хладмейстером над перевернутым томом Мопассана и старательно подсчитывает в нем буквы.",
        "anchor": "хладмейстером",
        "answerId": "vasinskiy"
      },
      {
        "id": "shefner_otmetatel_nevzgod_s7",
        "text": "Институтская библиотекарша смеется над просьбой выдать для подсчета букв полное собрание Боборыкина или Стендаля, указывая на давно опустошенные охотниками за премией полки.",
        "anchor": "Боборыкина",
        "answerId": "dusya"
      }
    ]
  },
  {
    "id": "shefner_skromny_geniy",
    "author": "В. С. Шефнер",
    "title": "Скромный гений",
    "file": "shefner_skromny_geniy.txt",
    "displayName": "Скромный гений.txt",
    "path": "shefner/shefner_skromny_geniy.txt",
    "subdir": "Шефнер",
    "characters": [
      {
        "id": "kladezev",
        "name": "Сергей",
        "surname": "Кладезев",
        "patronymic": "Владимирович",
        "role": "скромный ленинградский техник-контролер Трансэнергоучета и гениальный изобретатель-самоучка",
        "acts": true,
        "action": "создает на досуге водяные коньки, фотоприставку будущего, потолочную антигравитацию, прибор незримого присутствия и солнечный омолодитель, с помощью которого возвращает молодость себе и любимой Люсе",
        "anchor": "Склокомер-прерыватель"
      },
      {
        "id": "svetlana",
        "name": "Светлана",
        "role": "бойкая и разборчивая подруга Люси с Васильевского острова, мечтавшая о необыкновенном муже",
        "acts": true,
        "action": "катается с Сергеем по озеру на изобретенных для нее водяных коньках, отвергает его любовь как слишком обыкновенного парня и выходит замуж за карьериста-псевдоизобретателя Петю",
        "anchor": "девочка-вырвиглаз"
      },
      {
        "id": "lyusya",
        "name": "Люся",
        "role": "скромная машинистка конторы «Рояльзапчасть», всю жизнь хранившая верность Сергею",
        "acts": true,
        "action": "уходит от Сергея после рокового фотоснимка будущего с чужой женщиной в кресле, остается незамужней и спустя десятилетия обретает с Сергеем вторую молодость и счастье",
        "anchor": "Рояльзапчасть"
      },
      {
        "id": "tamara",
        "name": "Тамара",
        "role": "скучная и сварливая жена Сергея, выпускница института коннозаводства",
        "acts": true,
        "action": "выходит за Сергея ради городской прописки и отдельной комнаты, бесконечно вышивает на ковриках животных, попрекает мужа изобретательством и собирается уйти к отставному директору кладбища",
        "anchor": "коннозаводства"
      },
      {
        "id": "alfred",
        "name": "Альфред",
        "role": "равнодушный сын Сергея и Тамары, выпускник курсов гостиничных администраторов",
        "acts": true,
        "action": "уезжает работать администратором южной гостиницы, а приезжая в Ленинград, посмеивается над отцом и обсуждает с матерью ее нового поклонника",
        "anchor": "главснабженец"
      },
      {
        "id": "petya",
        "name": "Петя",
        "role": "муж Светланы, средний изобретатель комбината «Все для быта»",
        "acts": false
      },
      {
        "id": "direktor_kladbishcha",
        "role": "холостой отставной директор кладбища, ценитель вышивок Тамары",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "сказал он Светлане.",
        "speakerId": "kladezev",
        "aboutId": "svetlana"
      },
      {
        "quote": "это я тебе честно говорю.",
        "speakerId": "svetlana",
        "aboutId": "kladezev"
      },
      {
        "quote": "Это обыкновенный фотоаппарат ФЭД, только с приставкой.",
        "speakerId": "kladezev"
      },
      {
        "quote": "Фотоприставка берет только квадрат местности и то, что там будет.",
        "speakerId": "kladezev"
      },
      {
        "quote": "Нет, Сергей, не надо. Знаешь, я не хочу вмешиваться в твою судьбу.",
        "speakerId": "lyusya",
        "aboutId": "kladezev"
      },
      {
        "quote": "Хотя бы из уважения к моему высшему образованию, не ходи ты вниз",
        "speakerId": "tamara",
        "aboutId": "kladezev"
      },
      {
        "quote": "Пети есть уже самостоятельное изобретение",
        "speakerId": "svetlana"
      },
      {
        "quote": "Он был директором кладбища. Человек серьезный, чуткий.",
        "speakerId": "tamara"
      },
      {
        "quote": "Доведет тебя до ручки твое изобретательство!",
        "speakerId": "tamara",
        "aboutId": "kladezev"
      },
      {
        "quote": "Это Механический Универсальный Консервооткрывающий Агрегат",
        "speakerId": "svetlana"
      },
      {
        "quote": "Нет, ОСЭПСОН питается не от сети",
        "speakerId": "kladezev"
      },
      {
        "quote": "Сейчас сумерки на всей Земле, и на Марсе, и на Венере",
        "speakerId": "kladezev"
      }
    ],
    "hooks": [
      {
        "word": "девочка-вырвиглаз",
        "rare": true,
        "leadsTo": "svetlana"
      },
      {
        "word": "Фотоприставка",
        "rare": true,
        "leadsTo": "kladezev"
      },
      {
        "word": "АПМЕД",
        "rare": true,
        "leadsTo": "kladezev"
      },
      {
        "word": "АПМЕДу",
        "rare": true,
        "leadsTo": "kladezev"
      },
      {
        "word": "линолеумовую",
        "rare": true,
        "leadsTo": "kladezev"
      },
      {
        "word": "Трансэнергоучете",
        "rare": true,
        "leadsTo": "kladezev"
      },
      {
        "word": "Трансэнергоучет",
        "rare": true,
        "leadsTo": "kladezev"
      },
      {
        "word": "срочные-краткосрочные",
        "rare": true,
        "leadsTo": "alfred"
      },
      {
        "word": "Рояльзапчасть",
        "rare": true,
        "leadsTo": "lyusya"
      },
      {
        "word": "Склокомер-прерыватель",
        "rare": true,
        "leadsTo": "kladezev"
      },
      {
        "word": "склокопрерыватель",
        "rare": true,
        "leadsTo": "kladezev"
      },
      {
        "word": "главснабженец",
        "rare": true,
        "leadsTo": "alfred"
      },
      {
        "word": "АНЕЗП",
        "rare": true,
        "leadsTo": "kladezev"
      },
      {
        "word": "АНЕЗПа",
        "rare": true,
        "leadsTo": "kladezev"
      },
      {
        "word": "МУКУ-1",
        "rare": true,
        "leadsTo": "svetlana"
      },
      {
        "word": "Консервооткрывающий",
        "rare": true,
        "leadsTo": "svetlana"
      },
      {
        "word": "ЕГКОЦ",
        "rare": true,
        "leadsTo": "svetlana"
      },
      {
        "word": "Консервооткрывательный",
        "rare": true,
        "leadsTo": "svetlana"
      },
      {
        "word": "МУПОН",
        "rare": true,
        "leadsTo": "kladezev"
      },
      {
        "word": "ОСЭПСОН",
        "rare": true,
        "leadsTo": "kladezev"
      },
      {
        "word": "ОСЭПСОНа",
        "rare": true,
        "leadsTo": "kladezev"
      },
      {
        "word": "Солнечно-Энергетический",
        "rare": true,
        "leadsTo": "kladezev"
      },
      {
        "word": "Днепрогэсов",
        "rare": true,
        "leadsTo": "kladezev"
      },
      {
        "word": "электрохимический",
        "rare": true,
        "leadsTo": "kladezev"
      },
      {
        "word": "фотоувеличителя",
        "rare": true,
        "leadsTo": "kladezev"
      },
      {
        "word": "коннозаводства",
        "rare": true,
        "leadsTo": "tamara"
      },
      {
        "word": "Антигравитационный",
        "rare": true,
        "leadsTo": "kladezev"
      },
      {
        "word": "укупорку",
        "rare": true,
        "leadsTo": "svetlana"
      }
    ],
    "relations": [
      {
        "fromId": "tamara",
        "kind": "нелюбящая жена, вышедшая замуж ради комнаты в городе",
        "targetName": "Кладезев"
      },
      {
        "fromId": "alfred",
        "kind": "взрослый сын, уехавший работать в южную гостиницу",
        "targetName": "Тамарой"
      }
    ],
    "situations": [
      {
        "id": "shefner_skromny_geniy_s1",
        "text": "Чтобы прекращать ссоры соседей по коммунальной кухне в самом зародыше, застенчивый умелец собирает прибор Склокомер-прерыватель, распыляющий в воздухе валерьянку и духи под тихую музыку.",
        "anchor": "Склокомер-прерыватель",
        "answerId": "kladezev"
      },
      {
        "id": "shefner_skromny_geniy_s2",
        "text": "Бойкая красавица, слывшая в юности как девочка-вырвиглаз, с восторгом бегает ночью по озерной глади за сиренью на подаренных коньках, но отказывает влюбленному мастеру ради поисков необыкновенного жениха.",
        "anchor": "девочка-вырвиглаз",
        "answerId": "svetlana"
      },
      {
        "id": "shefner_skromny_geniy_s3",
        "text": "Спустя годы после войны тихая женщина по-прежнему живет одна на Васильевском острове, трудится машинисткой в конторе Рояльзапчасть и бережно хранит память о своей первой любви.",
        "anchor": "Рояльзапчасть",
        "answerId": "lyusya"
      },
      {
        "id": "shefner_skromny_geniy_s4",
        "text": "Окончив институт коннозаводства и не желая уезжать по распределению в провинцию, расчетливая незнакомка с фотографии выходит за владельца отдельной комнаты и целыми днями вышивает коврики.",
        "anchor": "коннозаводства",
        "answerId": "tamara"
      },
      {
        "id": "shefner_skromny_geniy_s5",
        "text": "Окончив срочные-краткосрочные курсы и перебравшись к морю, молодой гостиничный работник с завистью рассказывает матери о богатых постояльцах в номерах «люкс».",
        "anchor": "срочные-краткосрочные",
        "answerId": "alfred"
      },
      {
        "id": "shefner_skromny_geniy_s6",
        "text": "Постаревшая приятельница с гордостью описывает подруге пятитонный агрегат мужа и будущий городской центр ЕГКОЦ, куда хозяйки будут возить банки шпрот для открывания по квитанции.",
        "anchor": "ЕГКОЦ",
        "answerId": "svetlana"
      },
      {
        "id": "shefner_skromny_geniy_s7",
        "text": "Положив на подоконник вогнутое зеркальце и включив энергоемкий прибор ОСЭПСОН, изобретатель на время погружает Землю и соседние планеты в сумерки, возвращая себе и любимой двадцатилетний возраст.",
        "anchor": "ОСЭПСОН",
        "answerId": "kladezev"
      }
    ]
  },
  {
    "id": "wudhaus_bez_zameny_shtrafom",
    "author": "П. Г. Вудхауз",
    "title": "Без замены штрафом",
    "file": "wudhaus_bez_zameny_shtrafom.txt",
    "displayName": "Без замены штрафом.txt",
    "path": "wudhaus/wudhaus_bez_zameny_shtrafom.txt",
    "subdir": "Вудхауз",
    "characters": [
      {
        "id": "berti",
        "name": "Бертрам",
        "surname": "Вустер",
        "role": "молодой лондонский джентльмен, рассказчик (Берти)",
        "acts": true
      },
      {
        "id": "dzhivs",
        "surname": "Дживс",
        "role": "находчивый камердинер рассказчика",
        "acts": true,
        "action": "придумывает план поездки хозяина под чужим именем, а после разоблачения через своего кузена-констебля настраивает тётку арестованного друга против полиции",
        "anchor": "летаргия"
      },
      {
        "id": "sippi",
        "name": "Оливер",
        "surname": "Сипперлей",
        "patronymic": "Рандольф",
        "role": "молодой писатель, приятель рассказчика по прозвищу Сиппи",
        "acts": true
      },
      {
        "id": "eloiza",
        "name": "Элоиза",
        "surname": "Прингль",
        "role": "властная дочь профессора, кузина Гонории Глоссоп",
        "acts": true,
        "action": "неотступно водит мнимого гостя по университетским колледжам, вырывает у него папиросу в садовой беседке и пытается женить его на себе",
        "anchor": "Трэмпингтонской"
      },
      {
        "id": "professor_pringl",
        "surname": "Прингль",
        "role": "унылый профессор",
        "acts": true,
        "action": "принимает на своей загородной даче лжеплемянника старой приятельницы и представляет его домочадцам и шурину-психиатру",
        "anchor": "бычачьим"
      },
      {
        "id": "rodrik",
        "name": "Родрик",
        "surname": "Глоссоп",
        "role": "известный врач-психиатр, дядя Элоизы",
        "acts": true
      },
      {
        "id": "vera",
        "name": "Вера",
        "surname": "Сипперлей",
        "role": "персонаж истории",
        "acts": true,
        "action": "услышав от гостя, что её племянник ударил стража порядка и угодил в тюрьму, громко хохочет и заявляет, что гордится им",
        "anchor": "Беклей-на-Муре"
      },
      {
        "id": "dzhen",
        "name": "Джен",
        "role": "восьмидесятисемилетняя тётя профессора",
        "acts": true,
        "action": "обвиняет гостя в давних издевательствах над её котом, с криками стережёт питомца и видит, как постоялец лазит по трубам",
        "anchor": "Кутберта"
      },
      {
        "id": "sudya",
        "role": "судья на процессе после университетских состязаний",
        "acts": false
      },
      {
        "id": "missis_pringl",
        "surname": "Прингль",
        "role": "скорбная супруга профессора (урождённая мисс Блаттервик)",
        "acts": false
      },
      {
        "id": "mama_pringlya",
        "role": "престарелая мать профессора",
        "acts": false
      },
      {
        "id": "gonoriya",
        "name": "Гонория",
        "surname": "Глоссоп",
        "role": "бывшая невеста рассказчика, дочь сэра Родрика",
        "acts": false
      },
      {
        "id": "agata",
        "name": "Агата",
        "surname": "Грегсон",
        "role": "грозная тётя рассказчика (миссис Грегсон)",
        "acts": false
      },
      {
        "id": "egbert",
        "name": "Эгберт",
        "role": "сельский констебль в Паддоке, кузен камердинера",
        "acts": false
      },
      {
        "id": "persi",
        "name": "Перси",
        "role": "дядя рассказчика",
        "acts": false
      },
      {
        "id": "kutbert",
        "name": "Кутберт",
        "role": "старый кот тёти Джен (также упоминается кличка Тибби)",
        "acts": false
      },
      {
        "id": "pristav",
        "role": "судебный пристав в зале суда",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Вы должны ехать в Кембридж вместо мистера Сипперлея, сэр.",
        "speakerId": "dzhivs",
        "aboutId": "sippi"
      },
      {
        "quote": "прошамкала вторая руина, смотря",
        "speakerId": "dzhen",
        "aboutId": "sippi"
      },
      {
        "quote": "У тети Джен прекрасная память, несмотря на ее 87 лет",
        "speakerId": "professor_pringl",
        "aboutId": "dzhen"
      },
      {
        "quote": "У нее удивительное сходство с мисс Глоссоп, ее кузиной, сэр.",
        "speakerId": "dzhivs",
        "aboutId": "eloiza"
      },
      {
        "quote": "По моим сведениям, сэр, мисс Прингль училась еще лучше, чем мисс",
        "speakerId": "dzhivs",
        "aboutId": "eloiza"
      },
      {
        "quote": "Брат моей жены, сэр Родрик Глоссоп, должен сегодня к обеду приехать",
        "speakerId": "professor_pringl",
        "aboutId": "rodrik"
      },
      {
        "quote": "Он нам представился как Оливер Сипперлей",
        "speakerId": "professor_pringl",
        "aboutId": "berti"
      },
      {
        "quote": "Он ненормален! Сумасшедший!",
        "speakerId": "rodrik",
        "aboutId": "berti"
      },
      {
        "quote": "Если бы каждый молодой человек бил полисмена в живот, Англия стала",
        "speakerId": "vera"
      },
      {
        "quote": "От самого констебля, сэр. Это мой кузен.",
        "speakerId": "dzhivs"
      }
    ],
    "hooks": [
      {
        "word": "Прингли",
        "rare": true,
        "leadsTo": "professor_pringl"
      },
      {
        "word": "Рандольф",
        "rare": true,
        "leadsTo": "sippi"
      },
      {
        "word": "Паддоке",
        "rare": true,
        "leadsTo": "vera"
      },
      {
        "word": "Беклей-на-Муре",
        "rare": true,
        "leadsTo": "vera"
      },
      {
        "word": "Йоркшире",
        "rare": true,
        "leadsTo": "vera"
      },
      {
        "word": "Трэмпингтонской",
        "rare": true,
        "leadsTo": "eloiza"
      },
      {
        "word": "Элоиза",
        "rare": true,
        "leadsTo": "eloiza"
      },
      {
        "word": "Кутберта",
        "rare": true,
        "leadsTo": "dzhen"
      },
      {
        "word": "Тибби",
        "rare": true,
        "leadsTo": "dzhen"
      },
      {
        "word": "corpore",
        "rare": true,
        "leadsTo": "professor_pringl"
      },
      {
        "word": "летаргия",
        "rare": true,
        "leadsTo": "dzhivs"
      },
      {
        "word": "бычачьим",
        "rare": true,
        "leadsTo": "professor_pringl"
      },
      {
        "word": "метрдотель",
        "rare": true,
        "leadsTo": "berti"
      }
    ],
    "relations": [
      {
        "fromId": "eloiza",
        "kind": "кузина",
        "targetName": "Гонории"
      },
      {
        "fromId": "vera",
        "kind": "богатая тётка",
        "targetName": "Оливер"
      },
      {
        "fromId": "rodrik",
        "kind": "дядя (муж старшей сестры матери)",
        "targetName": "Элоиза"
      },
      {
        "fromId": "dzhen",
        "kind": "престарелая хозяйка кота",
        "targetName": "Кутберт"
      }
    ],
    "situations": [
      {
        "id": "wudhaus_bez_zameny_shtrafom_s1",
        "text": "На даче по Трэмпингтонской дороге решительная профессорская дочка берёт гостя в оборот, таскает его по десяткам колледжей и запрещает есть салат и курить папиросы.",
        "anchor": "Трэмпингтонской",
        "answerId": "eloiza"
      },
      {
        "id": "wudhaus_bez_zameny_shtrafom_s2",
        "text": "Престарелая родственница профессора врывается к садовой беседке с криками, глядя на зажмурившегося гостя так, словно застала его за расправой над старым котом по кличке Кутберта.",
        "anchor": "Кутберта",
        "answerId": "dzhen"
      },
      {
        "id": "wudhaus_bez_zameny_shtrafom_s3",
        "text": "В саду возле Беклей-на-Муре пожилая дама с лейкой выслушивает признание о том, что её племянник угодил за решётку за потасовку со стражем порядка, и внезапно заливается радостным смехом.",
        "anchor": "Беклей-на-Муре",
        "answerId": "vera"
      },
      {
        "id": "wudhaus_bez_zameny_shtrafom_s4",
        "text": "Изобретательный камердинер вовремя посылает в подарок своему родственнику по имени Эгберта пять фунтов, благодаря чему сельский страж порядка штрафует грозную тётушку за трёхкратные нарушения.",
        "anchor": "Эгберта",
        "answerId": "dzhivs"
      }
    ]
  },
  {
    "id": "wudhaus_komanduet_paradom_dzhivs",
    "author": "П. Г. Вудхауз",
    "title": "Командует парадом Дживс",
    "file": "wudhaus_komanduet_paradom_dzhivs.txt",
    "displayName": "Командует парадом Дживс.txt",
    "path": "wudhaus/wudhaus_komanduet_paradom_dzhivs.txt",
    "subdir": "Вудхауз",
    "characters": [
      {
        "id": "berti",
        "name": "Берти",
        "role": "молодой аристократ, рассказчик",
        "acts": true,
        "action": "нанимает в Лондоне нового камердинера, по требованию невесты похищает скандальные мемуары дяди, а после разрыва помолвки признаёт правоту слуги и уступает ему свой клетчатый костюм",
        "anchor": "Идиопсихологическая"
      },
      {
        "id": "dzhivs",
        "surname": "Дживс",
        "role": "новонанятый камердинер рассказчика",
        "acts": true,
        "action": "исцеляет хозяина фирменным утренним напитком, спасает его от обыска, тайком отправляет рукопись издателям, чтобы избавить барина от деспотичной невесты, и отдаёт его кричащий костюм садовнику",
        "anchor": "коэкстенсивны"
      },
      {
        "id": "florens",
        "name": "Флоренс",
        "surname": "Крэй",
        "role": "невеста рассказчика, дочь лорда Уорплсдона",
        "acts": true,
        "action": "заставляет жениха штудировать философские трактаты, требует выкрасть и уничтожить компрометирующие её отца воспоминания дяди, а узнав о доставке бандероли в издательство, расторгает помолвку",
        "anchor": "Шропшире"
      },
      {
        "id": "uilloubi",
        "name": "Уиллоуби",
        "role": "дядя рассказчика, владелец шропширской усадьбы «Уютное»",
        "acts": true,
        "action": "пишет откровенные мемуары о бурной молодости своих достопочтенных сверстников, подозревает домашнего вора после исчезновения пакета и устраивает обыск в комоде племянника",
        "anchor": "клептомании"
      },
      {
        "id": "edvin",
        "name": "Эдвин",
        "surname": "Крэй",
        "role": "четырнадцатилетний младший брат Флоренс, бойскаут",
        "acts": true,
        "action": "донимает обитателей усадьбы ежедневными добрыми делами, портит чужие коричневые ботинки чёрной ваксой и выдаёт дяде тайну спрятанного пакета",
        "anchor": "бойскаутом"
      },
      {
        "id": "ouksott",
        "surname": "Оукшотт",
        "role": "дворецкий в усадьбе «Уютное»",
        "acts": true,
        "action": "передаёт рассказчику поручение невесты по приезде и подтверждает хозяину дома, что на столе в холле не было пакета с рукописью при отправке почты",
        "anchor": "Оукшотт"
      },
      {
        "id": "medouz",
        "surname": "Медоуз",
        "role": "прежний слуга рассказчика, страдавший плоскостопием",
        "acts": true,
        "action": "попадается с поличным на краже хозяйских шёлковых носков и мелких вещей в усадьбе, за что лишается места",
        "anchor": "плоскостопием"
      },
      {
        "id": "uorplsdon",
        "surname": "Уорплсдон",
        "role": "вспыльчивый отец Флоренс и Эдвина (лорд Уорплсдон)",
        "acts": false
      },
      {
        "id": "agata",
        "name": "Агата",
        "role": "строгая тётя рассказчика",
        "acts": false
      },
      {
        "id": "fodergill",
        "name": "Обри",
        "surname": "Фодергилл",
        "role": "приятель рассказчика по лондонскому клубу",
        "acts": false
      },
      {
        "id": "mikin",
        "surname": "Микин",
        "role": "властный камердинер Обри Фодергилла",
        "acts": false
      },
      {
        "id": "emsvort",
        "surname": "Эмсворт",
        "role": "почтенный лорд из Бландинга, упомянутый в мемуарах",
        "acts": false
      },
      {
        "id": "dzhervas",
        "name": "Стэнли",
        "surname": "Джервас-Джервас",
        "role": "сэр, герой скандального эпизода в мемуарах",
        "acts": false
      },
      {
        "id": "riggz",
        "surname": "Риггз",
        "role": "совладелец издательства «Риггз и Баллинджер»",
        "acts": false
      },
      {
        "id": "ballindzher",
        "surname": "Баллинджер",
        "role": "совладелец издательства «Риггз и Баллинджер»",
        "acts": false
      },
      {
        "id": "karnabi",
        "surname": "Карнаби",
        "role": "леди, автор мемуаров «Восемьдесят интересных лет»",
        "acts": false
      },
      {
        "id": "berkli",
        "surname": "Беркли",
        "role": "гость усадьбы, живший в комнате рассказчика во время его отъезда",
        "acts": false
      },
      {
        "id": "maksvell",
        "surname": "Максвелл",
        "role": "гость усадьбы, редактор литературного ежемесячника",
        "acts": false
      },
      {
        "id": "tetka_dzhivsa",
        "role": "тётка камердинера, вылечившая отёчность ног мазью Уокиншоу",
        "acts": false
      },
      {
        "id": "mladshiy_sadovnik",
        "role": "младший садовник в усадьбе, получивший клетчатый костюм",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Меня прислала контора по найму, сэр",
        "speakerId": "dzhivs"
      },
      {
        "quote": "Послезавтра нам надо быть в Шропшире в усадьбе \"Уютное\".",
        "speakerId": "berti"
      },
      {
        "quote": "Надо перехватить рукопись, прежде чем она уйдет к \"Риггзу",
        "speakerId": "florens"
      },
      {
        "quote": "Я никогда не выйду за вас, если эти воспоминания увидят свет.",
        "speakerId": "florens",
        "aboutId": "berti"
      },
      {
        "quote": "А вдруг дядя Уиллоуби меня застукает? Он же не даст мне больше",
        "speakerId": "berti",
        "aboutId": "uilloubi"
      },
      {
        "quote": "Вынужден поставить вас в известность, сэр, что кто-то измазал ваши",
        "speakerId": "dzhivs"
      },
      {
        "quote": "Навожу порядок в вашей комнате. Это будет мое доброе дело за прошлую",
        "speakerId": "edvin"
      },
      {
        "quote": "Не этот ли ключ вам нужен, сэр? Он лежал в кармане ваших вечерних",
        "speakerId": "dzhivs",
        "aboutId": "uilloubi"
      },
      {
        "quote": "Вам известно, черт побери, что леди Флоренс расторгла нашу помолвку?",
        "speakerId": "berti",
        "aboutId": "florens"
      },
      {
        "quote": "Благодарю вас, сэр. Я отдал его вчера вечером младшему садовнику.",
        "speakerId": "dzhivs"
      }
    ],
    "hooks": [
      {
        "word": "Уиллоуби",
        "rare": true,
        "leadsTo": "uilloubi"
      },
      {
        "word": "бойскаутом",
        "rare": true,
        "leadsTo": "edvin"
      },
      {
        "word": "шропширскую",
        "rare": true,
        "leadsTo": "uilloubi"
      },
      {
        "word": "Шропшире",
        "rare": true,
        "leadsTo": "florens"
      },
      {
        "word": "Медоуз",
        "rare": true,
        "leadsTo": "medouz"
      },
      {
        "word": "коэкстенсивны",
        "rare": true,
        "leadsTo": "dzhivs"
      },
      {
        "word": "Идиопсихологическая",
        "rare": true,
        "leadsTo": "berti"
      },
      {
        "word": "Оукшотт",
        "rare": true,
        "leadsTo": "ouksott"
      },
      {
        "word": "Мергатройдам",
        "rare": true,
        "leadsTo": "florens"
      },
      {
        "word": "Раффлс",
        "rare": true,
        "leadsTo": "edvin"
      },
      {
        "word": "плоскостопием",
        "rare": true,
        "leadsTo": "medouz"
      },
      {
        "word": "хорьковатой",
        "rare": true,
        "leadsTo": "edvin"
      },
      {
        "word": "мустанг-иноходец",
        "rare": true,
        "leadsTo": "berti"
      },
      {
        "word": "клептомании",
        "rare": true,
        "leadsTo": "uilloubi"
      },
      {
        "word": "феноменологична",
        "rare": true,
        "leadsTo": "berti"
      }
    ],
    "relations": [
      {
        "fromId": "edvin",
        "kind": "четырнадцатилетний младший брат",
        "targetName": "Флоренс"
      },
      {
        "fromId": "florens",
        "kind": "дочь вспыльчивого лорда",
        "targetName": "Уорплсдон"
      },
      {
        "fromId": "berti",
        "kind": "племянник владельца усадьбы",
        "targetName": "Уиллоуби"
      }
    ],
    "situations": [
      {
        "id": "wudhaus_komanduet_paradom_dzhivs_s1",
        "text": "Уволив прежнего слугу, который страдал плоскостопием и попался на воровстве шёлковых носков, рассказчик обращается в контору по найму за новым камердинером.",
        "anchor": "плоскостопием",
        "answerId": "medouz"
      },
      {
        "id": "wudhaus_komanduet_paradom_dzhivs_s2",
        "text": "Решительная невеста, узнав, что завтрашней почтой рукопись уйдёт в издательство, уезжает на бал к Мергатройдам и под угрозой разрыва помолвки требует от жениха уничтожить пакет.",
        "anchor": "Мергатройдам",
        "answerId": "florens"
      },
      {
        "id": "wudhaus_komanduet_paradom_dzhivs_s3",
        "text": "Несносный подросток с хорьковатой физиономией без спроса наводит порядок в чужой спальне, пачкает уличную обувь чёрной ваксой, а затем доносит дяде на спрятанный свёрток.",
        "anchor": "хорьковатой",
        "answerId": "edvin"
      },
      {
        "id": "wudhaus_komanduet_paradom_dzhivs_s4",
        "text": "Обеспокоенный пропажей своей бандероли владелец усадьбы рассуждает о признаках клептомании, после чего под выдуманным предлогом принимается обыскивать ящики комода в комнате племянника.",
        "anchor": "клептомании",
        "answerId": "uilloubi"
      },
      {
        "id": "wudhaus_komanduet_paradom_dzhivs_s5",
        "text": "Невозмутимый камердинер сам отсылает спорные мемуары в печать, объясняя потрясённому хозяину тщеславие стариков на примере родственницы, лечившей ноги мазью Уокиншоу.",
        "anchor": "Уокиншоу",
        "answerId": "dzhivs"
      },
      {
        "id": "wudhaus_komanduet_paradom_dzhivs_s6",
        "text": "Проснувшись поутру после расторжения помолвки и открыв наугад заумную книгу, где мысль названа нежизненной и феноменологична сама по себе, молодой человек с облегчением восстанавливает слугу в должности.",
        "anchor": "феноменологична",
        "answerId": "berti"
      },
      {
        "id": "wudhaus_komanduet_paradom_dzhivs_s7",
        "text": "Пожилой дворецкий отвозит на сельскую почту всю домашнюю корреспонденцию и твёрдо заявляет хозяину усадьбы, что никакого пакета с воспоминаниями на столе в холле не лежало.",
        "anchor": "пакета",
        "answerId": "ouksott"
      }
    ]
  },
  {
    "id": "wudhaus_nahodchivost_dzhivsa",
    "author": "П. Г. Вудхауз",
    "title": "Находчивость Дживса",
    "file": "wudhaus_nahodchivost_dzhivsa.txt",
    "displayName": "Находчивость Дживса.txt",
    "path": "wudhaus/wudhaus_nahodchivost_dzhivsa.txt",
    "subdir": "Вудхауз",
    "characters": [
      {
        "id": "berti",
        "surname": "Вустер",
        "role": "молодой лондонский джентльмен, рассказчик (Берти)",
        "acts": true,
        "action": "покупает на аукционе кричащую китайскую вазу, а чтобы разрушить страх приятеля перед школьным наставником, вешает над дверью редакции пакет с мукой и в финале сам попадает под него",
        "anchor": "Стренду"
      },
      {
        "id": "dzhivs",
        "surname": "Дживс",
        "role": "находчивый камердинер рассказчика",
        "acts": true,
        "action": "вызывает робкого редактора в квартиру хозяина, оглушает его ракеткой для гольфа ради объяснения с поэтессой и заодно разбивает безвкусную фарфоровую вазу",
        "anchor": "протелефонировать"
      },
      {
        "id": "sippi",
        "surname": "Сипперлей",
        "role": "редактор еженедельного журнала «Майфэр Газетт» (Сиппи)",
        "acts": true,
        "action": "робеет перед возлюбленной поэтессой и бывшим инспектором колледжа, но после устроенного слугой происшествия добивается помолвки и весело отвергает занудные статьи наставника",
        "anchor": "тойтерьерам"
      },
      {
        "id": "uoterbyuri",
        "surname": "Уотербюри",
        "role": "бывший инспектор колледжа, автор скучных учёных статей",
        "acts": true,
        "action": "заваливает редакцию бывшего ученика тяжеловесными статьями, высокомерно ждёт его в кабинете и с негодованием уходит после совета писать о комнатных собачках",
        "anchor": "Тосканы"
      },
      {
        "id": "gvendolen",
        "name": "Гвендолен",
        "surname": "Мун",
        "role": "романтичная поэтесса, возлюбленная и невеста редактора",
        "acts": false
      },
      {
        "id": "agata",
        "name": "Агата",
        "surname": "Грегсон",
        "role": "грозная тётя рассказчика (миссис Грегсон)",
        "acts": false
      },
      {
        "id": "fosh",
        "surname": "Фош",
        "role": "прославленный французский маршал, упомянутый рассказчиком",
        "acts": false
      },
      {
        "id": "bellomc",
        "surname": "Белломц",
        "role": "братья, владельцы складов семян в здании редакции",
        "acts": false
      },
      {
        "id": "betti_butl",
        "name": "Бетти",
        "surname": "Бутл",
        "role": "светская леди по прозвищу «Куку», сестра герцогини Пиблс",
        "acts": false
      },
      {
        "id": "pibls",
        "surname": "Пиблс",
        "role": "герцогиня, сестра леди Бетти Бутл",
        "acts": false
      },
      {
        "id": "malchik_posylnyj",
        "role": "посыльный мальчик в справочном отделе редакции, читающий о Тарзане",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Вы говорите, что ваза нарушает стиль комнаты. А мне она нравится.",
        "speakerId": "berti"
      },
      {
        "quote": "Поэтесса мисс Гвендолен Мун. Ты знаешь ее?",
        "speakerId": "sippi"
      },
      {
        "quote": "В его присутствии я становлюсь хуже жеваной промокательной бумаги.",
        "speakerId": "sippi",
        "aboutId": "uoterbyuri"
      },
      {
        "quote": "Поэтесса, написавшая \"Осенние листья\", \"Это было в июне\" и другие",
        "speakerId": "dzhivs"
      },
      {
        "quote": "Я полагал бы, что мистеру Сипперлею следует сперва объясниться",
        "speakerId": "dzhivs",
        "aboutId": "sippi"
      },
      {
        "quote": "Дживс! После завтрака купите фунта полтора муки. Остальное предоставьте мне.",
        "speakerId": "berti"
      },
      {
        "quote": "Да, вы опоздали. Вы заставили меня прождать более получаса",
        "speakerId": "uoterbyuri",
        "aboutId": "sippi"
      },
      {
        "quote": "Сейчас, например, мне нужна статейка о комнатных собачках.",
        "speakerId": "sippi"
      },
      {
        "quote": "Я не имею никакого желания работать в этом направлении",
        "speakerId": "uoterbyuri"
      },
      {
        "quote": "Я сообщил, что новая ваза свалилась ему на голову, сэр.",
        "speakerId": "dzhivs",
        "aboutId": "sippi"
      }
    ],
    "hooks": [
      {
        "word": "Майфэр",
        "rare": true,
        "leadsTo": "sippi"
      },
      {
        "word": "Стренду",
        "rare": true,
        "leadsTo": "berti"
      },
      {
        "word": "Тосканы",
        "rare": true,
        "leadsTo": "uoterbyuri"
      },
      {
        "word": "Нероновы",
        "rare": true,
        "leadsTo": "uoterbyuri"
      },
      {
        "word": "Тацита",
        "rare": true,
        "leadsTo": "uoterbyuri"
      },
      {
        "word": "Уотербюри",
        "rare": true,
        "leadsTo": "uoterbyuri"
      },
      {
        "word": "Ковент-Гарден",
        "rare": true,
        "leadsTo": "sippi"
      },
      {
        "word": "промокательной",
        "rare": true,
        "leadsTo": "sippi"
      },
      {
        "word": "фокстрот",
        "rare": true,
        "leadsTo": "berti"
      },
      {
        "word": "набалдашник",
        "rare": true,
        "leadsTo": "berti"
      },
      {
        "word": "пекинцам",
        "rare": true,
        "leadsTo": "sippi"
      },
      {
        "word": "гриффонам",
        "rare": true,
        "leadsTo": "sippi"
      },
      {
        "word": "тойтерьерам",
        "rare": true,
        "leadsTo": "sippi"
      },
      {
        "word": "драмкружках",
        "rare": true,
        "leadsTo": "uoterbyuri"
      },
      {
        "word": "протелефонировать",
        "rare": true,
        "leadsTo": "dzhivs"
      }
    ],
    "relations": [
      {
        "fromId": "sippi",
        "kind": "влюблённый жених поэтессы",
        "targetName": "Гвендолен"
      },
      {
        "fromId": "sippi",
        "kind": "бывший ученик грозного инспектора колледжа",
        "targetName": "Уотербюри"
      }
    ],
    "situations": [
      {
        "id": "wudhaus_nahodchivost_dzhivsa_s1",
        "text": "Прогуливаясь по Стренду, молодой джентльмен попадает на уличный аукцион и покупает яркую китайскую вазу с драконами, которую сурово бракует его камердинер.",
        "anchor": "Стренду",
        "answerId": "berti"
      },
      {
        "id": "wudhaus_nahodchivost_dzhivsa_s2",
        "text": "Величественный посетитель с римским носом приносит в редакцию новый опус и требует отвести ему место получше, чем прежней статье о крестьянах Тосканы.",
        "anchor": "Тосканы",
        "answerId": "uoterbyuri"
      },
      {
        "id": "wudhaus_nahodchivost_dzhivsa_s3",
        "text": "Пройдя мимо складов братьев Белломц и выпроводив посыльного мальчика, рассказчик взбирается на стул и пристраивает над дверью приёмной увесистый кулёк с мукой.",
        "anchor": "Белломц",
        "answerId": "berti"
      },
      {
        "id": "wudhaus_nahodchivost_dzhivsa_s4",
        "text": "Окрылённый помолвкой редактор врывается в кабинет, возвращает бывшему инспектору статью о драматургах и весело советует писать заметки про модных собачек, уделив внимание тойтерьерам.",
        "anchor": "тойтерьерам",
        "answerId": "sippi"
      },
      {
        "id": "wudhaus_nahodchivost_dzhivsa_s5",
        "text": "Невозмутимый слуга решается протелефонировать возлюбленной редактора о несчастном случае, предварительно оглушив самого гостя ракеткой для гольфа и разбив хозяйскую вазу.",
        "anchor": "протелефонировать",
        "answerId": "dzhivs"
      }
    ]
  },
  {
    "id": "wudhaus_sekretar_ministra",
    "author": "П. Г. Вудхауз",
    "title": "Секретарь министра",
    "file": "wudhaus_sekretar_ministra.txt",
    "displayName": "Секретарь министра.txt",
    "path": "wudhaus/wudhaus_sekretar_ministra.txt",
    "subdir": "Вудхауз",
    "characters": [
      {
        "id": "berti",
        "name": "Берти",
        "surname": "Вустер",
        "role": "молодой джентльмен, рассказчик",
        "acts": true,
        "action": "приезжает в загородное имение тётки, терпит запрет на курение и игру в гольф с министром, в грозу сам карабкается от злого лебедя на крышу беседки, а в финале сбегает от должности секретаря",
        "anchor": "Вулэм-Черсей"
      },
      {
        "id": "dzhivs",
        "surname": "Дживс",
        "role": "находчивый камердинер рассказчика",
        "acts": true,
        "action": "усмиряет рассвирепевшего лебедя плащом и багром, а затем приписывает угон лодки собственному хозяину, разом спасая его друга от увольнения, а барина — от скучной службы у министра",
        "anchor": "склероза"
      },
      {
        "id": "bingo",
        "name": "Бинго",
        "surname": "Литтль",
        "role": "школьный друг рассказчика, временный домашний учитель латыни и греческого",
        "acts": true,
        "action": "проигрывает на скачках деньги уехавшей в Америку жены, тайно нанимается воспитателем к кузену друга и из-за страсти к теннису упускает подопечного из виду",
        "anchor": "Итоне"
      },
      {
        "id": "filmer",
        "surname": "Фильмер",
        "role": "высокочтимый министр и председатель Антитабачной Лиги",
        "acts": true,
        "action": "уличает хозяйского сына в курении, а во время грозы оказывается заперт без лодки на озёрном островке и сидит под ливнем на крыше беседки, спасаясь от лебедя",
        "anchor": "Антитабачной"
      },
      {
        "id": "agata",
        "name": "Агата",
        "surname": "Грегсон",
        "role": "властная тётя рассказчика, хозяйка имения в Вулэм-Черсей",
        "acts": true,
        "action": "вызывает племянника в своё имение, запрещает ему пить, курить и выражаться и тайно намеревается устроить его личным секретарём к гостящему министру",
        "anchor": "косырем"
      },
      {
        "id": "tomas",
        "name": "Томас",
        "surname": "Грегсон",
        "role": "озорной двоюродный брат рассказчика, сын тёти Агаты (Том)",
        "acts": true,
        "action": "попадается министру с папиросой в кустах и в отместку по примеру книжного пирата угоняет лодку доносчика, оставляя его мокнуть на острове",
        "anchor": "Флинт"
      },
      {
        "id": "pervis",
        "surname": "Пэрвис",
        "role": "камердинер тёти Агаты",
        "acts": true,
        "action": "слышит разговор хозяйки о будущем секретаре и стучится к принимающему ванну племяннику с повторным вызовом миссис Грегсон",
        "anchor": "хинина"
      },
      {
        "id": "rozi",
        "name": "Рози",
        "surname": "Бэнкс",
        "role": "знаменитая романистка, супруга Бинго Литтля",
        "acts": false
      },
      {
        "id": "spenser",
        "name": "Спенсер",
        "surname": "Грегсон",
        "role": "муж тёти Агаты, финансист, разбогатевший на суматрском каучуке",
        "acts": false
      },
      {
        "id": "vikarij",
        "role": "сельский викарий, соперник по игре в теннис",
        "acts": false
      },
      {
        "id": "robert",
        "name": "Роберт",
        "role": "любимый пёс тёти Агаты",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Телеграмма отправлена из Вулэм-Черсей, сэр.",
        "speakerId": "dzhivs"
      },
      {
        "quote": "председатель Антитабачной Лиги.",
        "speakerId": "agata",
        "aboutId": "filmer"
      },
      {
        "quote": "воспитатель моего кузена Томаса.",
        "speakerId": "berti",
        "aboutId": "bingo"
      },
      {
        "quote": "Оно облегчает циркуляцию крови, предохраняет артерии от склероза.",
        "speakerId": "dzhivs"
      },
      {
        "quote": "Неужели ты поставил все двести фунтов на одну лошадь?",
        "speakerId": "berti",
        "aboutId": "bingo"
      },
      {
        "quote": "Он переехал туда на лодке, сэр. Но Томас угнал его лодку.",
        "speakerId": "dzhivs",
        "aboutId": "tomas"
      },
      {
        "quote": "К несчастью, я имел случай хорошо разглядеть лебедя",
        "speakerId": "filmer"
      },
      {
        "quote": "Я убежден, что мою лодку угнал Томас, сын хозяйки.",
        "speakerId": "filmer",
        "aboutId": "tomas"
      },
      {
        "quote": "Я полагаю, что она хотела бы вас видеть вторично, сэр.",
        "speakerId": "pervis",
        "aboutId": "agata"
      },
      {
        "quote": "Я решил сказать мистеру Фильмеру, что лодку угнали вы, сэр.",
        "speakerId": "dzhivs",
        "aboutId": "berti"
      }
    ],
    "hooks": [
      {
        "word": "Вулэм-Черсей",
        "rare": true,
        "leadsTo": "berti"
      },
      {
        "word": "косырем",
        "rare": true,
        "leadsTo": "agata"
      },
      {
        "word": "Фильмером",
        "rare": true,
        "leadsTo": "filmer"
      },
      {
        "word": "Фильмер",
        "rare": true,
        "leadsTo": "filmer"
      },
      {
        "word": "Антитабачной",
        "rare": true,
        "leadsTo": "filmer"
      },
      {
        "word": "Итоне",
        "rare": true,
        "leadsTo": "bingo"
      },
      {
        "word": "Аскоте",
        "rare": true,
        "leadsTo": "bingo"
      },
      {
        "word": "Флинт",
        "rare": true,
        "leadsTo": "tomas"
      },
      {
        "word": "Октагон",
        "rare": true,
        "leadsTo": "filmer"
      },
      {
        "word": "Октагона",
        "rare": true,
        "leadsTo": "filmer"
      },
      {
        "word": "постскриптумами",
        "rare": true,
        "leadsTo": "agata"
      },
      {
        "word": "склероза",
        "rare": true,
        "leadsTo": "dzhivs"
      },
      {
        "word": "ревматизм",
        "rare": true,
        "leadsTo": "bingo"
      },
      {
        "word": "манкирует",
        "rare": true,
        "leadsTo": "filmer"
      },
      {
        "word": "макинтош",
        "rare": true,
        "leadsTo": "berti"
      },
      {
        "word": "островитянина",
        "rare": true,
        "leadsTo": "filmer"
      },
      {
        "word": "багор",
        "rare": true,
        "leadsTo": "dzhivs"
      },
      {
        "word": "хинина",
        "rare": true,
        "leadsTo": "pervis"
      }
    ],
    "relations": [
      {
        "fromId": "agata",
        "kind": "супруга разбогатевшего финансиста",
        "targetName": "Спенсер"
      },
      {
        "fromId": "berti",
        "kind": "намеченный тёткой будущий личный секретарь министра",
        "targetName": "Фильмер"
      }
    ],
    "situations": [
      {
        "id": "wudhaus_sekretar_ministra_s1",
        "text": "Получив грозный вызов погостить в Вулэм-Черсей и загадочную телеграмму без подписи, молодой джентльмен уныло завтракает ветчиной и гадает, что задумала его суровая родственница.",
        "anchor": "Вулэм-Черсей",
        "answerId": "berti"
      },
      {
        "id": "wudhaus_sekretar_ministra_s2",
        "text": "Хозяйка загородного имения, строчившая письма с едкими постскриптумами, требует от приехавшего племянника бросить табак и спиртное ради важного гостя.",
        "anchor": "постскриптумами",
        "answerId": "agata"
      },
      {
        "id": "wudhaus_sekretar_ministra_s3",
        "text": "Старый товарищ по учёбе в Итоне прячется в садовых кустах и признаётся, что проиграл деньги жены на хромой лошади и потому вынужден служить домашним учителем.",
        "anchor": "Итоне",
        "answerId": "bingo"
      },
      {
        "id": "wudhaus_sekretar_ministra_s4",
        "text": "Начитавшись приключенческого романа, где действовал грозный пират Флинт, мстительный мальчишка отвязывает лодку и оставляет своего обидчика мокнуть под ливнем посреди озера.",
        "anchor": "Флинт",
        "answerId": "tomas"
      },
      {
        "id": "wudhaus_sekretar_ministra_s5",
        "text": "Высокочтимый гость забирается на крышу садовой беседки под названием Октагон и громко зовёт на помощь, спасаясь от проливного дождя и разъярённого лебедя.",
        "anchor": "Октагон",
        "answerId": "filmer"
      },
      {
        "id": "wudhaus_sekretar_ministra_s6",
        "text": "Предусмотрительно прихватив багор и накинув непромокаемое пальто на голову шипящей птицы, находчивый камердинер вызволяет пленников с острова, а затем сваливает угон лодки на собственного барина.",
        "anchor": "багор",
        "answerId": "dzhivs"
      }
    ]
  },
  {
    "id": "wudhaus_tovarishch_bingo",
    "author": "П. Г. Вудхауз",
    "title": "Товарищ Бинго",
    "file": "wudhaus_tovarishch_bingo.txt",
    "displayName": "Товарищ Бинго.txt",
    "path": "wudhaus/wudhaus_tovarishch_bingo.txt",
    "subdir": "Вудхауз",
    "characters": [
      {
        "id": "berti",
        "name": "Бертрам",
        "surname": "Вустер",
        "role": "молодой лондонский джентльмен, рассказчик (Берти)",
        "acts": true,
        "action": "слушает в воскресном парке уличных ораторов, беседует с получившим титул пэра дядей друга, а затем вынужденно принимает у себя на чаепитии шумную компанию революционеров",
        "anchor": "Манчестер-Сквер"
      },
      {
        "id": "bingo",
        "name": "Ричард",
        "surname": "Литтл",
        "role": "влюбчивый приятель рассказчика по прозвищу Бинго",
        "acts": true,
        "action": "ради новой возлюбленной покупает накладную бороду до пояса, вступает в кружок уличных агитаторов, публично бранит в парке собственного дядю и приводит соратников в квартиру друга поесть сардин и оладий",
        "anchor": "Гудвудских"
      },
      {
        "id": "bitlshem",
        "surname": "Литтл",
        "role": "разбогатевший дядя Ричарда, новоиспечённый пэр (лорд Битлшем)",
        "acts": true,
        "action": "щеголяет в парке в цилиндре и клетчатых брюках, хвастается скаковым жеребцом по кличке Морской Ветерок и багровеет от гнева, когда бородатый оратор высмеивает его обжорство",
        "anchor": "Битлшемом"
      },
      {
        "id": "dzhivs",
        "surname": "Дживс",
        "role": "невозмутимый камердинер рассказчика",
        "acts": true,
        "action": "едва не теряет самообладание при виде каштановой бороды гостя, терпеливо сносит фамильярные поучения старого революционера и докладывает хозяину о ревности соперника",
        "anchor": "раболепие"
      },
      {
        "id": "roubotem",
        "surname": "Роуботем",
        "role": "воинственный старик-революционер из движения «Провозвестники красной зари»",
        "acts": true,
        "action": "подозрительно осматривает уютную квартиру хозяина, отчитывает камердинера за обращение «сэр», но добреет после сардин и шести чашек чая",
        "anchor": "феодальной"
      },
      {
        "id": "sharlotta",
        "name": "Шарлотта",
        "surname": "Роуботем",
        "patronymic": "Корде",
        "role": "пышнотелая дочь старого революционера с золотыми зубами",
        "acts": true,
        "action": "восхищается красноречием нового поклонника, с аппетитом набрасывается на угощение за чайным столом и игриво шлёпает кавалера в коридоре на глазах у прежнего жениха",
        "anchor": "империале"
      },
      {
        "id": "bat",
        "surname": "Бат",
        "role": "хмурый член революционного кружка с зычным голосом, соперник в любви",
        "acts": true,
        "action": "ревнует невесту к новому оратору и громогласно обличает хозяина квартиры за отнятые у бедняков яства, предварительно съев за столом всю ветчину и яичницу",
        "anchor": "филиппики"
      },
      {
        "id": "ledi_bitlshem",
        "role": "супруга лорда Битлшема, любительница лошадиных скачек",
        "acts": false
      },
      {
        "id": "richmond",
        "surname": "Ричмонд",
        "role": "герцог, владелец резиденции в Суссексе близ ипподрома Гудвуд",
        "acts": false
      },
      {
        "id": "gonoriya",
        "name": "Гонория",
        "surname": "Глоссоп",
        "role": "прежнее увлечение Бинго, упомянутая рассказчиком девица",
        "acts": false
      },
      {
        "id": "ateist",
        "role": "гундосый уличный оратор-атеист с заячьей губой в парке",
        "acts": false
      }
    ],
    "phrases": [
      {
        "quote": "Да. Женитьба открыла мне новые горизонты. Жена увлекается скачками",
        "speakerId": "bitlshem"
      },
      {
        "quote": "Уйдемте отсюда, мистер Вустер",
        "speakerId": "bitlshem"
      },
      {
        "quote": "На империале автобуса. Ее зовут Шарлотта Корде Роуботем.",
        "speakerId": "bingo",
        "aboutId": "sharlotta"
      },
      {
        "quote": "Нам подавай яичницу, оладьи, ветчину, джем, кексы и сардины.",
        "speakerId": "bingo"
      },
      {
        "quote": "Меня беспокоит мистер Литтл. Не буду вам пока ничего говорить",
        "speakerId": "berti",
        "aboutId": "bingo"
      },
      {
        "quote": "Товарищ Литтл обладает незаурядным красноречием",
        "speakerId": "roubotem",
        "aboutId": "bingo"
      },
      {
        "quote": "И не говори мне \"сэр\". Называй меня просто \"товарищ\".",
        "speakerId": "roubotem",
        "aboutId": "dzhivs"
      },
      {
        "quote": "Позвольте поблагодарить вас за гостеприимство, товарищ Вустер",
        "speakerId": "roubotem",
        "aboutId": "berti"
      },
      {
        "quote": "Все это вырвано изо рта изголодавшихся бедняков!",
        "speakerId": "bat"
      },
      {
        "quote": "Я это понял, сэр. Она только что отшлепала его в коридоре.",
        "speakerId": "dzhivs",
        "aboutId": "sharlotta"
      }
    ],
    "hooks": [
      {
        "word": "Гайд-Парке",
        "rare": true,
        "leadsTo": "berti"
      },
      {
        "word": "Манчестер-Сквер",
        "rare": true,
        "leadsTo": "berti"
      },
      {
        "word": "Битлшемом",
        "rare": true,
        "leadsTo": "bitlshem"
      },
      {
        "word": "Битлшем",
        "rare": true,
        "leadsTo": "bitlshem"
      },
      {
        "word": "Гудвуд",
        "rare": true,
        "leadsTo": "bitlshem"
      },
      {
        "word": "Гудвудский",
        "rare": true,
        "leadsTo": "berti"
      },
      {
        "word": "Корде",
        "rare": true,
        "leadsTo": "sharlotta"
      },
      {
        "word": "Роуботем",
        "rare": true,
        "leadsTo": "roubotem"
      },
      {
        "word": "Роуботемом",
        "rare": true,
        "leadsTo": "roubotem"
      },
      {
        "word": "Парк-Лейн",
        "rare": true,
        "leadsTo": "roubotem"
      },
      {
        "word": "Гудвудских",
        "rare": true,
        "leadsTo": "bingo"
      },
      {
        "word": "бледно-лиловые",
        "rare": true,
        "leadsTo": "bitlshem"
      },
      {
        "word": "Толстосумам",
        "rare": true,
        "leadsTo": "bingo"
      },
      {
        "word": "империале",
        "rare": true,
        "leadsTo": "sharlotta"
      },
      {
        "word": "баронета",
        "rare": true,
        "leadsTo": "bingo"
      },
      {
        "word": "оладий",
        "rare": true,
        "leadsTo": "dzhivs"
      },
      {
        "word": "Пышнотелая",
        "rare": true,
        "leadsTo": "sharlotta"
      },
      {
        "word": "раболепие",
        "rare": true,
        "leadsTo": "dzhivs"
      },
      {
        "word": "феодальной",
        "rare": true,
        "leadsTo": "roubotem"
      },
      {
        "word": "филиппики",
        "rare": true,
        "leadsTo": "bat"
      }
    ],
    "relations": [
      {
        "fromId": "bingo",
        "kind": "племянник новоиспечённого лорда",
        "targetName": "Битлшем"
      },
      {
        "fromId": "sharlotta",
        "kind": "пышнотелая дочь старого революционера",
        "targetName": "Роуботем"
      },
      {
        "fromId": "bat",
        "kind": "ревнивый жених и соратник",
        "targetName": "Шарлотта"
      }
    ],
    "situations": [
      {
        "id": "wudhaus_tovarishch_bingo_s1",
        "text": "Направляясь в воскресенье навестить знакомых на Манчестер-Сквер, вернувшийся из Америки рассказчик сворачивает в парк послушать уличных проповедников и митингующих чудаков.",
        "anchor": "Манчестер-Сквер",
        "answerId": "berti"
      },
      {
        "id": "wudhaus_tovarishch_bingo_s2",
        "text": "Разодетый в пух и прах толстяк в шелковом цилиндре гордо сообщает, что стал именоваться лордом Битлшемом и обзавёлся конюшней скаковых лошадей, но вскоре багровеет от брани бородатого оратора.",
        "anchor": "Битлшемом",
        "answerId": "bitlshem"
      },
      {
        "id": "wudhaus_tovarishch_bingo_s3",
        "text": "Влюбчивый молодой повеса покупает густую накладную бороду, выступает с пламенными речами против богачей и мечтает разбогатеть на Гудвудских скачках ради женитьбы.",
        "anchor": "Гудвудских",
        "answerId": "bingo"
      },
      {
        "id": "wudhaus_tovarishch_bingo_s4",
        "text": "Дородная девица с золотыми зубами, с которой молодой человек познакомился под дождём на империале автобуса, с аппетитом уплетает угощение и в шутку шлёпает поклонника в коридоре.",
        "anchor": "империале",
        "answerId": "sharlotta"
      },
      {
        "id": "wudhaus_tovarishch_bingo_s5",
        "text": "Пожилой поборник революции хлопает прислуживающего камердинера по плечу, называет его пережитком феодальной эпохи, а после шести чашек чая и сардин дружелюбно прощается с хозяином дома.",
        "anchor": "феодальной",
        "answerId": "roubotem"
      },
      {
        "id": "wudhaus_tovarishch_bingo_s6",
        "text": "Хмурый соперник с громовым голосом мечет гневные филиппики против кулинарных излишеств богачей, предварительно уничтожив за чайным столом всю поданную ветчину.",
        "anchor": "филиппики",
        "answerId": "bat"
      },
      {
        "id": "wudhaus_tovarishch_bingo_s7",
        "text": "Вышколенный слуга едва не теряет дар речи при виде каштановой бороды гостя и молча терпит упрёки старого бунтаря за излишнее раболепие перед господами.",
        "anchor": "раболепие",
        "answerId": "dzhivs"
      }
    ]
  }
];
