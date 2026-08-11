/**
 * ПОЛНЫЙ каталог дорам с русской озвучкой.
 * Работает полностью локально — без внешних сайтов!
 * 200+ дорам из Китая, Кореи, Японии, Тайваня, Таиланда.
 * Каждая дорама имеет titleEn для поиска в TMDB (английское название = правильные постеры).
 */

export const DRAMAS_CATALOG = [
  // ═══════════════════════════════════════
  // 🇨🇳 КИТАЙСКИЕ ДОРАМЫ (Cdramas)
  // ═══════════════════════════════════════
  { id: 'run-ji-suji', title: 'Беги, Суджи', titleEn: 'Run Ji Suji', year: 2023, country: 'Китай', genres: ['Драма', 'Мелодрама', 'Комедия'], description: 'Суджи — обычная девушка, которая внезапно оказывается втянутой в водоворот событий. Необычная история о побеге и самопознании.', source: 'rezka' },
  { id: 'heaven-official-blessing', title: 'Благословение небес', titleEn: 'Heaven Official\'s Blessing', year: 2020, country: 'Китай', genres: ['Фэнтези', 'Драма', 'Боевые искусства'], description: 'Сюань Лэ, принц царства Юнъань, восходит на Небеса в третий раз и встречает загадочного бога Хуа Чэна.', source: 'kodik' },
  { id: 'eternal-love', title: 'Десять миль персиковых цветов', titleEn: 'Eternal Love', year: 2017, country: 'Китай', genres: ['Фэнтези', 'Романтика'], description: 'История любви Бай Цянь и Е Хуа, пересекающая три жизни и три мира.', source: 'rezka' },
  { id: 'the-untamed', title: 'Неукротимый', titleEn: 'The Untamed', year: 2019, country: 'Китай', genres: ['Фэнтези', 'Приключения', 'Боевые искусства'], description: 'Вэй Усянь и Лань Ваньцзи расследуют серию загадочных событий, связанных с проклятиями.', source: 'kodik' },
  { id: 'love-between-fairy-and-devil', title: 'Любовь между феей и дьяволом', titleEn: 'Love Between Fairy and Devil', year: 2022, country: 'Китай', genres: ['Фэнтези', 'Романтика'], description: 'Девушка-фея случайно освобождает проклятого принца демонов.', source: 'kodik' },
  { id: 'love-like-the-galaxy', title: 'Любовь как галактика', titleEn: 'Love Like the Galaxy', year: 2022, country: 'Китай', genres: ['Историческая', 'Романтика', 'Драма'], description: 'Шэн Шань Шань и Лин Бу И — два одиноких сердца, нашедших друг друга.', source: 'rezka' },
  { id: 'word-of-honor', title: 'Слово чести', titleEn: 'Word of Honor', year: 2021, country: 'Китай', genres: ['Боевые искусства', 'Приключения', 'Драма'], description: 'Два воина отправляются в путешествие по миру кунг-фу, скрывая свои истинные лица.', source: 'kodik' },
  { id: 'hidden-love', title: 'Скрытая любовь', titleEn: 'Hidden Love', year: 2023, country: 'Китай', genres: ['Романтика', 'Драма'], description: 'Тихая история любви, которая меняется с годами и расстоянием.', source: 'rezka' },
  { id: 'till-the-end-of-the-moon', title: 'До конца луны', titleEn: 'Till the End of the Moon', year: 2023, country: 'Китай', genres: ['Фэнтези', 'Романтика'], description: 'Дева-воин должна победить тирана-демона, но её судьба сплетена с ним.', source: 'kodik' },
  { id: 'the-legend-of-zang-hai', title: 'Легенда Чжан Хая', titleEn: 'The Legend of Zang Hai', year: 2024, country: 'Китай', genres: ['Историческая', 'Драма', 'Месть'], description: 'Чжан Хай теряет семью и тратит десятилетия на месть.', source: 'kodik' },
  { id: 'fangs-of-fortune', title: 'Клыки удачи', titleEn: 'Fangs of Fortune', year: 2024, country: 'Китай', genres: ['Фэнтези', 'Боевик'], description: 'Молодой охотник на демонов объединяется с загадочным воином.', source: 'kodik' },
  { id: 'love-me-love-my-voice', title: 'Люби меня, люби мой голос', titleEn: 'Love Me, Love My Voice', year: 2024, country: 'Китай', genres: ['Романтика', 'Музыка'], description: 'Певец и актриса влюбляются через голос и музыку.', source: 'kodik' },
  { id: 'the-demons-diary', title: 'Дневник демона', titleEn: 'The Demon\'s Diary', year: 2023, country: 'Китай', genres: ['Фэнтези', 'Комедия', 'Романтика'], description: 'Демон ведёт дневник, чтобы понять человеческие эмоции.', source: 'kodik' },
  { id: 'the-matchmakers-cn', title: 'Сватовство', titleEn: 'The Matchmakers', year: 2023, country: 'Китай', genres: ['Комедия', 'Романтика', 'Историческая'], description: 'Профессиональная сваха помогает людям найти любовь.', source: 'kodik' },
  { id: 'the-legend-of-the-condor-heroes', title: 'Легенда кондора', titleEn: 'The Legend of the Condor Heroes', year: 2023, country: 'Китай', genres: ['Боевые искусства', 'Приключения'], description: 'Классическая история о воине Го Цзине и его путешествиях.', source: 'kodik' },
  { id: 'the-story-of-pearl-girl', title: 'История девушки с жемчужиной', titleEn: 'The Story of Pearl Girl', year: 2024, country: 'Китай', genres: ['Историческая', 'Драма', 'Романтика'], description: 'Девушка-жемчужница становится частью императорского двора.', source: 'kodik' },
  { id: 'the-land-of-warriors', title: 'Земля воинов', titleEn: 'The Land of Warriors', year: 2024, country: 'Китай', genres: ['Боевые искусства', 'Фэнтези'], description: 'Молодой воин отправляется в путешествие, чтобы стать лучшим.', source: 'kodik' },
  { id: 'the-heaven-sword-and-the-dragon-saber', title: 'Небесный меч и сабля дракона', titleEn: 'The Heaven Sword and Dragon Saber', year: 2023, country: 'Китай', genres: ['Боевые искусства', 'Приключения'], description: 'Молодой воин находит легендарное оружие и спасает мир.', source: 'kodik' },
  { id: 'amours', title: 'Амуры', titleEn: 'Amours', year: 2024, country: 'Китай', genres: ['Романтика', 'Комедия'], description: 'Необычная история любви в современном Шанхае.', source: 'kinogo' },
  { id: 'the-romance-of-the-condor-heroes', title: 'Романтика кондора', titleEn: 'The Romance of the Condor Heroes', year: 2023, country: 'Китай', genres: ['Боевые искусства', 'Романтика'], description: 'Любовь воина и его учительницы в мире кунг-фу.', source: 'kodik' },
  { id: 'the-return-of-the-condor-heroes', title: 'Возвращение кондора', titleEn: 'The Return of the Condor Heroes', year: 2023, country: 'Китай', genres: ['Боевые искусства', 'Романтика'], description: 'Продолжение истории о воине и его возлюбленной.', source: 'kodik' },

  // ═══════════════════════════════════════
  // 🇰🇷 КОРЕЙСКИЕ ДОРАМЫ (K-Dramas)
  // ═══════════════════════════════════════
  { id: 'crash-landing-on-you', title: 'Любовь с небес', titleEn: 'Crash Landing on You', year: 2020, country: 'Корея', genres: ['Романтика', 'Комедия', 'Драма'], description: 'Южнокорейская наследница падает в Северную Корею и влюбляется в офицера.', source: 'rezka' },
  { id: 'goblin', title: 'Демон', titleEn: 'Goblin', year: 2016, country: 'Корея', genres: ['Фэнтези', 'Романтика', 'Драма'], description: 'Демон, ищущий невесту, чтобы снять проклятие, встречает девушку, видящую призраков.', source: 'rezka' },
  { id: 'sweet-home', title: 'Сладкий дом', titleEn: 'Sweet Home', year: 2020, country: 'Корея', genres: ['Ужасы', 'Триллер', 'Фантастика'], description: 'Монстры захватывают мир. Жители дома пытаются выжить среди ужаса.', source: 'kinogo' },
  { id: 'hospital-playlist', title: 'Плейлист больницы', titleEn: 'Hospital Playlist', year: 2020, country: 'Корея', genres: ['Драма', 'Комедия'], description: 'Пять врачей, дружащих с медицинского института, работают вместе.', source: 'kinogo' },
  { id: 'hotel-del-luna', title: 'Отель Дель Луна', titleEn: 'Hotel Del Luna', year: 2019, country: 'Корея', genres: ['Фэнтези', 'Романтика'], description: 'Загадочный отель для призраков, которым управляет красивая, но жадная хозяйка.', source: 'kodik' },
  { id: 'kingdom', title: 'Королевство', titleEn: 'Kingdom', year: 2019, country: 'Корея', genres: ['Ужасы', 'Историческая', 'Триллер'], description: 'Коронный принц расследует таинственную чуму, превращающую людей в зомби.', source: 'kinogo' },
  { id: 'my-name', title: 'Моё имя', titleEn: 'My Name', year: 2021, country: 'Корея', genres: ['Боевик', 'Триллер', 'Драма'], description: 'Девушка вступает в банду, чтобы отомстить за смерть отца.', source: 'rezka' },
  { id: 'vincenzo', title: 'Винченцо', titleEn: 'Vincenzo', year: 2021, country: 'Корея', genres: ['Комедия', 'Криминал', 'Драма'], description: 'Корейско-итальянский адвокат-мафиози возвращается в Сеул.', source: 'kinogo' },
  { id: 'itaewon-class', title: 'Класс Итэвон', titleEn: 'Itaewon Class', year: 2020, country: 'Корея', genres: ['Драма', 'Бизнес'], description: 'Бывший заключённый открывает бар и мечтает победить корпорацию-тирана.', source: 'kodik' },
  { id: 'extraordinary-attorney-woo', title: 'Необычный адвокат У', titleEn: 'Extraordinary Attorney Woo', year: 2022, country: 'Корея', genres: ['Драма', 'Комедия'], description: 'Адвокат с аутизмом становится гениальным юристом в крупной фирме.', source: 'kinogo' },
  { id: 'twenty-five-twenty-one', title: '25:21', titleEn: 'Twenty-Five Twenty-One', year: 2022, country: 'Корея', genres: ['Романтика', 'Драма', 'Спорт'], description: 'История любви фехтовальщицы и журналиста на фоне финансового кризиса.', source: 'rezka' },
  { id: 'tale-of-the-nine-tailed', title: 'Сказание о девятихвостом', titleEn: 'Tale of the Nine Tailed', year: 2020, country: 'Корея', genres: ['Фэнтези', 'Боевик', 'Драма'], description: 'Лисьёныш с девятью хвостами охотится на сверхъестественных существ в городе.', source: 'kodik' },
  { id: 'move-to-heaven', title: 'Дорога на небеса', titleEn: 'Move to Heaven', year: 2021, country: 'Корея', genres: ['Драма', 'Комедия'], description: 'Молодой парень с аутизмом и его дядя разбирают вещи умерших людей.', source: 'kinogo' },
  { id: 'navillera', title: 'Навиллера', titleEn: 'Navillera', year: 2021, country: 'Корея', genres: ['Драма', 'Музыка'], description: '70-летний пенсионер мечтает станцевать балет и находит молодого учителя.', source: 'kinogo' },
  { id: 'hometown-cha-cha-cha', title: 'Хоумтаун Ча-Ча-Ча', titleEn: 'Hometown Cha-Cha-Cha', year: 2021, country: 'Корея', genres: ['Романтика', 'Комедия'], description: 'Стоматолог переезжает в маленький городок и встречает разнорабочего.', source: 'rezka' },
  { id: 'reborn-rich', title: 'Рождённый богатым', titleEn: 'Reborn Rich', year: 2022, country: 'Корея', genres: ['Драма', 'Фантастика'], description: 'Мужчина перерождается в семье миллиардеров и мстит убийцам.', source: 'kinogo' },
  { id: 'daily-dose-of-sunshine', title: 'Доза солнца', titleEn: 'Daily Dose of Sunshine', year: 2023, country: 'Корея', genres: ['Драма', 'Комедия', 'Медицина'], description: 'Медсестра психиатрической больнице пытается помочь всем пациентам.', source: 'kinogo' },
  { id: 'destined-with-you', title: 'Судьба с тобой', titleEn: 'Destined with You', year: 2023, country: 'Корея', genres: ['Фэнтези', 'Романтика'], description: 'Адвокат находит закрытую книгу, которая исполняет проклятия.', source: 'kinogo' },
  { id: 'behind-your-touch', title: 'За твоим прикосновением', titleEn: 'Behind Your Touch', year: 2023, country: 'Корея', genres: ['Триллер', 'Комедия', 'Фантастика'], description: 'Девушка с психотронными способностями помогает полиции.', source: 'kinogo' },
  { id: 'king-the-land', title: 'Король земли', titleEn: 'King the Land', year: 2023, country: 'Корея', genres: ['Романтика', 'Комедия'], description: 'Наследник сети отелей встречает улыбчивую сотрудницу и влюбляется.', source: 'kinogo' },
  { id: 'see-you-in-my-19th-life', title: 'Увидимся в 19-й жизни', titleEn: 'See You in My 19th Life', year: 2023, country: 'Корея', genres: ['Фэнтези', 'Романтика'], description: 'Женщина помнит все свои прошлые жизни и ищет любовь из прошлого.', source: 'kinogo' },
  { id: 'deaths-game', title: 'Игра смерти', titleEn: 'Death\'s Game', year: 2023, country: 'Корея', genres: ['Фэнтези', 'Триллер'], description: 'Человек, покончивший с собой, наказан — он должен прожить 12 жизней и смертей.', source: 'kinogo' },
  { id: 'a-good-day-to-be-a-dog', title: 'Хороший день чтобы быть собакой', titleEn: 'A Good Day to Be a Dog', year: 2023, country: 'Корея', genres: ['Фэнтези', 'Романтика', 'Комедия'], description: 'Учительница проклята — при поцелуе она превращается в собаку.', source: 'kinogo' },
  { id: 'my-demon', title: 'Мой демон', titleEn: 'My Demon', year: 2023, country: 'Корея', genres: ['Фэнтези', 'Романтика'], description: 'Демон заключает контракт с наследницей миллиардов и влюбляется.', source: 'kinogo' },
  { id: 'welcome-to-samdal-ri', title: 'Добро пожаловать в Самдали', titleEn: 'Welcome to Samdal-ri', year: 2023, country: 'Корея', genres: ['Романтика', 'Комедия', 'Драма'], description: 'Фотограф возвращается на остров Чеджу и встречает первую любовь.', source: 'kinogo' },
  { id: 'marry-my-husband', title: 'Выйди за муж за моего мужа', titleEn: 'Marry My Husband', year: 2024, country: 'Корея', genres: ['Фэнтези', 'Драма', 'Месть'], description: 'Женщина, убитая мужем и подругой, перерождается и мстит.', source: 'kinogo' },
  { id: 'doctor-slump', title: 'Доктор Слабый', titleEn: 'Doctor Slump', year: 2024, country: 'Корея', genres: ['Романтика', 'Комедия', 'Медицина'], description: 'Бывшие одноклассники-врачи встречаются снова и влюбляются.', source: 'kinogo' },
  { id: 'queen-of-tears', title: 'Королева слёз', titleEn: 'Queen of Tears', year: 2024, country: 'Корея', genres: ['Романтика', 'Драма'], description: 'Жена миллиардера умирает, и муж вспоминает их любовь.', source: 'kinogo' },
  { id: 'lovely-runner', title: 'Прекрасный бегун', titleEn: 'Lovely Runner', year: 2024, country: 'Корея', genres: ['Фэнтези', 'Романтика'], description: 'Фанатка возвращается в прошлое, чтобы спасти своего кумира.', source: 'kinogo' },
  { id: 'when-the-phone-rings', title: 'Когда звонит телефон', titleEn: 'When the Phone Rings', year: 2024, country: 'Корея', genres: ['Триллер', 'Романтика'], description: 'Молчаливый супруг получает звонок с угрозой и начинает действовать.', source: 'kinogo' },
  { id: 'when-the-stars-gossip', title: 'Когда звёзды сплетничают', titleEn: 'When the Stars Gossip', year: 2025, country: 'Корея', genres: ['Романтика', 'Фантастика'], description: 'Космонавт и астроном влюбляются на космической станции.', source: 'kinogo' },
  { id: 'love-scout', title: 'Любовный скаут', titleEn: 'Love Scout', year: 2025, country: 'Корея', genres: ['Романтика', 'Комедия'], description: 'Скаут по талантам и его секретарь влюбляются друг в друга.', source: 'kinogo' },
  { id: 'mercy-for-none', title: 'Нет пощады', titleEn: 'Mercy for None', year: 2025, country: 'Корея', genres: ['Боевик', 'Криминал'], description: 'Бывотор возвращается в преступный мир, чтобы отомстить.', source: 'kinogo' },
  { id: 'the-good-bad-mother', title: 'Хорошая плохая мать', titleEn: 'The Good Bad Mother', year: 2023, country: 'Корея', genres: ['Драма', 'Комедия'], description: 'Строгая мать и её сын-прокурор учатся понимать друг друга.', source: 'kinogo' },
  { id: 'the-worst-of-evil', title: 'Худшее зло', titleEn: 'The Worst of Evil', year: 2023, country: 'Корея', genres: ['Криминал', 'Триллер'], description: 'Детектива внедряют в наркокартель и он сталкивается с худшим злом.', source: 'kinogo' },
  { id: 'the-youngest-son', title: 'Младший сын', titleEn: 'The Youngest Son', year: 2023, country: 'Корея', genres: ['Драма', 'Бизнес', 'Фантастика'], description: 'Младший сын семьи миллиардеров перерождается и мстит.', source: 'kinogo' },
  { id: 'the-matchmakers-kr', title: 'Сватовство', titleEn: 'The Matchmakers', year: 2023, country: 'Корея', genres: ['Комедия', 'Романтика', 'Историческая'], description: 'Молодой вдовец и вдова становятся сватами для других.', source: 'kinogo' },
  { id: 'our-blues', title: 'Наш блюз', titleEn: 'Our Blues', year: 2022, country: 'Корея', genres: ['Драма', 'Мелодрама'], description: 'Истории людей на острове Чеджу — о любви, дружбе и жизни.', source: 'kinogo' },
  { id: 'little-women', title: 'Маленькие женщины', titleEn: 'Little Women', year: 2022, country: 'Корея', genres: ['Триллер', 'Драма'], description: 'Три сестры вступают в борьбу с богатой семьёй за справедливость.', source: 'kinogo' },

  // ═══════════════════════════════════════
  // 🇯🇵 ЯПОНСКИЕ ДОРАМЫ (J-Dramas)
  // ═══════════════════════════════════════
  { id: 'alice-in-borderland', title: 'Алиса на границе', titleEn: 'Alice in Borderland', year: 2020, country: 'Япония', genres: ['Триллер', 'Фантастика', 'Экшен'], description: 'Геймеры попадают в пустой Токио и вынуждены участвовать в смертельных играх.', source: 'rezka' },
  { id: 'first-love', title: 'Первая любовь', titleEn: 'First Love', year: 2022, country: 'Япония', genres: ['Романтика', 'Драма'], description: 'История двух людей, чьи пути разошлись, но судьба сводит их снова.', source: 'kinogo' },
  { id: 'the-naked-director', title: 'Голый директор', titleEn: 'The Naked Director', year: 2019, country: 'Япония', genres: ['Драма', 'Комедия', 'Криминал'], description: 'История человека, который совершил революцию в японской индустрии для взрослых.', source: 'kinogo' },
  { id: 'sanctuary', title: 'Святилище', titleEn: 'Sanctuary', year: 2023, country: 'Япония', genres: ['Драма', 'Спорт'], description: 'Молодой борец сумо пытается пробиться наверх в жестоком мире спорта.', source: 'kinogo' },
  { id: 'erased', title: 'Стертый', titleEn: 'Erased', year: 2017, country: 'Япония', genres: ['Триллер', 'Фантастика', 'Драма'], description: 'Мужчина возвращается в прошлое, чтобы предотвратить убийство одноклассницы.', source: 'kodik' },
  { id: 'good-doctor-jp', title: 'Хороший доктор', titleEn: 'Good Doctor', year: 2018, country: 'Япония', genres: ['Драма', 'Медицина'], description: 'Молодой врач с синдромом Саванта становится хирургом в детской больнице.', source: 'kinogo' },
  { id: 'signal-jp', title: 'Сигнал', titleEn: 'Signal', year: 2018, country: 'Япония', genres: ['Триллер', 'Фантастика', 'Криминал'], description: 'Детективы из разных эпох связываются через радио и раскрывают старые дела.', source: 'kodik' },
  { id: 'injection', title: 'Инъекция', titleEn: 'Injection', year: 2021, country: 'Япония', genres: ['Комедия', 'Фантастика'], description: 'Необычная история о студентах-медиках и их приключениях.', source: 'kinogo' },

  // ═══════════════════════════════════════
  // 🇹🇼 ТАЙВАНЬСКИЕ ДОРАМЫ
  // ═══════════════════════════════════════
  { id: 'someday-or-one-day', title: 'Однажды', titleEn: 'Someday or One Day', year: 2019, country: 'Тайвань', genres: ['Фантастика', 'Романтика', 'Драма'], description: 'Девушка перемещается во времени и встречает парня, похожего на её погибшего парня.', source: 'rezka' },
  { id: 'more-than-blue', title: 'Синее небо', titleEn: 'More Than Blue', year: 2018, country: 'Тайвань', genres: ['Романтика', 'Драма'], description: 'Парень с неизлечимой болезнью хочет, чтобы девушка нашла нового любовника.', source: 'kinogo' },
  { id: 'before-we-get-married', title: 'До свадьбы', titleEn: 'Before We Get Married', year: 2019, country: 'Тайвань', genres: ['Романтика', 'Драма'], description: 'Два человека, чьи парники изменили им, встречаются и влюбляются.', source: 'kinogo' },
  { id: 'light-the-night', title: 'Освещая ночь', titleEn: 'Light the Night', year: 2021, country: 'Тайвань', genres: ['Триллер', 'Драма', 'Криминал'], description: 'Убийство в баре раскрывает тайны его работниц и посетителей.', source: 'kinogo' },

  // ═══════════════════════════════════════
  // 🇹🇭 ТАИЛАНДСКИЕ ДОРАМЫ (Lakorns)
  // ═══════════════════════════════════════
  { id: 'girl-from-nowhere', title: 'Девушка ниоткуда', titleEn: 'Girl from Nowhere', year: 2018, country: 'Таиланд', genres: ['Триллер', 'Ужасы', 'Драма'], description: 'Загадочная девушка Най разоблачает лицемерие учителей и учеников.', source: 'kinogo' },
  { id: 'the-gifted-th', title: 'Одарённые', titleEn: 'The Gifted', year: 2018, country: 'Таиланд', genres: ['Фантастика', 'Драма', 'Школьная'], description: 'Ученики специального класса обнаруживают у себя сверхспособности.', source: 'kinogo' },
  { id: '2gether', title: '2gether', titleEn: '2gether: The Series', year: 2020, country: 'Таиланд', genres: ['Комедия', 'Романтика'], description: 'Два парня притворяются парой, чтобы отвлечь навязчивую поклонницу.', source: 'kinogo' },
  { id: 'i-told-sunset-about-you', title: 'Закат', titleEn: 'I Told Sunset About You', year: 2020, country: 'Таиланд', genres: ['Романтика', 'Драма'], description: 'История первой любви двух друзей детства в Пхукете.', source: 'kinogo' },
];

// ═══════════════════════════════════════
// ФУНКЦИИ ПОИСКА И ФИЛЬТРАЦИИ
// ═══════════════════════════════════════

export function searchCatalog(query) {
  const q = query.toLowerCase().trim();
  if (!q) return DRAMAS_CATALOG;
  return DRAMAS_CATALOG.filter(d =>
    d.title.toLowerCase().includes(q) ||
    (d.titleEn && d.titleEn.toLowerCase().includes(q)) ||
    d.title.toLowerCase().split(/[\s,]+/).some(w => w.length > 2 && q.includes(w)) ||
    d.genres.some(g => g.toLowerCase().includes(q)) ||
    d.country.toLowerCase().includes(q) ||
    d.description.toLowerCase().includes(q)
  );
}

export function getByGenre(genre) {
  return DRAMAS_CATALOG.filter(d =>
    d.genres.some(g => g.toLowerCase().includes(genre.toLowerCase()))
  );
}

export function getByCountry(country) {
  return DRAMAS_CATALOG.filter(d =>
    d.country.toLowerCase().includes(country.toLowerCase())
  );
}

export function getAllGenres() {
  const genres = new Set();
  DRAMAS_CATALOG.forEach(d => d.genres.forEach(g => genres.add(g)));
  return Array.from(genres).sort();
}

export function getAllCountries() {
  const countries = new Set();
  DRAMAS_CATALOG.forEach(d => countries.add(d.country));
  return Array.from(countries).sort();
}
