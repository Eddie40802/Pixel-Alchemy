'use strict';
// 多語系：程式裡以中文原文當作 key，切到英文時查下面的對照表
// 同一個中文在不同地方要有不同翻譯時，用「原文|情境」區分，顯示中文時會去掉情境
(function (PA) {
  const EN = {
    // ── 頁面與控制列 ──
    '像素煉金術': 'Pixel Alchemy',
    '控制列': 'Controls',
    '暫停': 'Pause',
    '繼續': 'Resume',
    '暫停／繼續（空白鍵）': 'Pause / resume (Space)',
    '暫停（空白鍵）': 'Pause (Space)',
    '繼續（空白鍵）': 'Resume (Space)',
    '前進一幀': 'Step one frame',
    '前進一幀（.）': 'Step one frame (.)',
    '模擬速度': 'Simulation speed',
    '復原': 'Undo',
    '復原（Ctrl+Z）': 'Undo (Ctrl+Z)',
    '清空畫面': 'Clear canvas',
    '清空畫面（Delete）': 'Clear canvas (Delete)',
    '熱成像': 'Thermal',
    '熱成像（H）': 'Thermal view (H)',
    '光暈': 'Bloom',
    '光暈（B）': 'Bloom (B)',
    '音效': 'Sound',
    '音效（M）': 'Sound (M)',
    '任務': 'Challenges',
    '任務|hud': 'Challenge',
    '場景': 'Scenes',
    '存檔': 'Saves',
    '截圖': 'Screenshot',
    '圖鑑': 'Reactions',
    '反應圖鑑': 'Reaction collection',
    '設定': 'Settings',
    '操作說明': 'Help',
    '操作說明（?）': 'Help (?)',

    // ── 歡迎畫面 ──
    '歡迎來到像素煉金術': 'Welcome to Pixel Alchemy',
    '每一顆像素都有溫度、密度和脾氣。混合它們，看看會發生什麼事。': 'Every pixel has a temperature, a density and a temper. Mix them and see what happens.',
    '<b>左鍵</b>畫出元素，<b>右鍵</b>擦除，<b>滾輪</b>調整筆刷': '<b>Left-click</b> to draw, <b>right-click</b> to erase, <b>scroll</b> to resize the brush',
    '試試把<b>水</b>倒進<b>熔岩</b>，或用<b>閃電</b>劈向沙地': 'Try pouring <b>water</b> onto <b>lava</b>, or strike sand with <b>lightning</b>',
    '每發現一種新反應，都會記錄在<b>圖鑑</b>裡': 'Every new reaction you find is recorded under <b>Reactions</b>',
    '想挑戰看看？右上角的<b>任務</b>有 9 個關卡': 'Want a goal? There are 9 levels under <b>Challenges</b> at the top',
    '開始實驗': 'Start experimenting',

    // ── 任務 HUD ──
    '下一關': 'Next',
    '重來': 'Retry',
    '離開': 'Quit',
    '完成': 'Cleared',
    '失敗': 'Failed',
    '提示：{hint}': 'Hint: {hint}',
    '用時 {t} 秒': 'Time: {t} s',
    '用時 {t} 秒・新紀錄': 'Time: {t} s · New record',

    // ── 狀態列 ──
    '模擬': 'Sim',
    '粒子': 'Particles',
    '格數': 'Cells',
    '把滑鼠移到畫面上': 'Move the mouse over the canvas',
    '按住畫面就能作畫': 'Hold to draw',
    '燃燒中': 'burning',
    '帶電': 'charged',

    // ── 側邊面板 ──
    '工具與元素': 'Tools and elements',
    '工具': 'Tools',
    '筆刷': 'Brush',
    '筆刷大小': 'Brush size',
    '筆刷形狀': 'Brush shape',
    '圓形': 'Round',
    '方形': 'Square',
    '覆蓋已有元素': 'Replace existing',
    '環境': 'Environment',
    '天氣': 'Weather',
    '晴': 'Clear',
    '雨': 'Rain',
    '雷雨': 'Storm',
    '天空': 'Sky',
    '夜晚': 'Night',
    '白天': 'Day',
    '日夜循環': 'Cycle',
    '氣溫': 'Air temp',
    '元素': 'Elements',
    '{n} 種': '{n}',
    '搜尋元素': 'Search elements',
    '搜尋元素（按 / 鍵）': 'Search elements (press /)',
    '最近使用': 'Recent',
    '找不到符合的元素': 'No matching elements',
    '關閉': 'Close',
    '{name}（{hot}）— {desc}': '{name} ({hot}): {desc}',
    '{name}：{desc}': '{name}: {desc}',

    // ── 工具 ──
    '畫筆': 'Brush',
    '按住拖曳畫出元素': 'Drag to draw elements',
    '直線': 'Line',
    '拖曳拉出一條直線': 'Drag to draw a straight line',
    '矩形': 'Rectangle',
    '拖曳畫出實心矩形，按住 Shift 只畫外框': 'Drag to draw a filled rectangle. Hold Shift for an outline',
    '填滿': 'Fill',
    '把相連的同種元素整片換掉': 'Replace a connected area of the same element',
    '橡皮擦': 'Eraser',
    '擦掉元素（右鍵也可以）': 'Erase elements (right-click works too)',
    '加熱': 'Heat',
    '按住持續加熱': 'Hold to heat',
    '冷卻': 'Cool',
    '按住持續降溫': 'Hold to cool',
    '引力': 'Gravity',
    '把物質吸到游標周圍，按住 Shift 變成斥力': 'Pull matter toward the cursor. Hold Shift to push it away',
    '強風': 'Wind',
    '朝拖曳方向把物質吹飛': 'Blow matter in the direction you drag',
    '閃電': 'Lightning',
    '從天而降的閃電，會劈中第一個碰到的東西': 'A bolt from the sky that hits the first thing in its way',
    '炸彈': 'Bomb',
    '在點擊處引爆，威力隨筆刷大小變化': 'Explodes where you click. A bigger brush makes a bigger blast',
    '吸管': 'Eyedropper',
    '選取畫面上的元素（滑鼠中鍵也可以）': 'Pick an element from the canvas (middle-click works too)',

    // ── 分類與狀態 ──
    '空': 'Empty',
    '粉末': 'Powder',
    '液體': 'Liquid',
    '氣體': 'Gas',
    '固體': 'Solid',
    '能量': 'Energy',
    '生命': 'Life',
    '特殊': 'Special',

    // ── 元素資訊 ──
    '狀態': 'State',
    '密度': 'Density',
    '溫度': 'Temp',
    '點燃': 'Lights at',
    '消滅': 'Dies above',
    '耐熱上限': 'Dies above',
    '燃點': 'Ignites at',
    '引爆': 'Detonates at',
    '沸點': 'Boils at',
    '熔點': 'Melts at',
    '凍死': 'Dies below',
    '凝結': 'Condenses at',
    '凝固|temp': 'Solidifies at',
    '冷卻成灰': 'Turns to ash at',
    '導電': 'Conductive',
    '燃燒': 'Burns at',

    // ── 元素 ──
    '空氣': 'Air',
    '沙子': 'Sand',
    '最經典的粉末。1300°C 以上熔成玻璃。': 'The classic powder. Melts into glass above 1300°C.',
    '泥土': 'Dirt',
    '堆得比沙子陡。種子會在泥土上發芽。': 'Piles up steeper than sand. Seeds sprout on it.',
    '碎石': 'Gravel',
    '岩石碎塊，爆炸後常會看到。1100°C 熔化。': 'Broken rock, often left by explosions. Melts at 1100°C.',
    '雪': 'Snow',
    '鬆軟的雪，-8°C。遇熱或遇鹽會融化。': 'Soft snow at -8°C. Melts with heat or salt.',
    '鹽': 'Salt',
    '溶於水變成鹽水，也能讓冰雪融化。': 'Dissolves in water to make salt water. Also melts ice and snow.',
    '火藥': 'Gunpowder',
    '遇火或 220°C 就爆炸，會一路連鎖反應。': 'Explodes on contact with fire or at 220°C, and sets off a chain reaction.',
    '鋁熱劑': 'Thermite',
    '很難點燃（800°C），一旦燒起來可達 2800°C，水也撲不滅。': 'Hard to ignite (800°C), but burns at 2800°C and water cannot put it out.',
    '灰燼': 'Ash',
    '燃燒後的殘渣，輕到可以浮在水面上。': 'What is left after burning. Light enough to float on water.',
    '餘燼': 'Ember',
    '發光的炭火，會慢慢冷卻成灰燼。': 'Glowing coals that slowly cool to ash.',
    '煙火': 'Firework',
    '點燃後衝上天空綻放，每一顆的顏色都不一樣。': 'Light it and it shoots up and bursts. Every one has a different color.',
    '水': 'Water',
    '0°C 結冰、100°C 沸騰。能導電，也能滅火。': 'Freezes at 0°C and boils at 100°C. Conducts electricity and puts out fires.',
    '鹽水': 'Salt water',
    '比水重、更導電。煮乾後會留下鹽。': 'Heavier and more conductive than water. Leaves salt when boiled dry.',
    '油': 'Oil',
    '浮在水上，非常易燃，水撲不滅。': 'Floats on water. Highly flammable, and water cannot put it out.',
    '熔岩': 'Lava',
    '1550°C 的熔融岩石，冷到 750°C 以下凝固成石頭。': 'Molten rock at 1550°C. Hardens into stone below 750°C.',
    '酸液': 'Acid',
    '腐蝕大部分物質。玻璃和牆壁擋得住它。': 'Eats through most things. Glass and walls can hold it.',
    '液態氮': 'Liquid nitrogen',
    '-196°C，瞬間凍結碰到的一切。': 'At -196°C, it instantly freezes whatever it touches.',
    '熔融金屬': 'Molten metal',
    '1650°C 的液態金屬，冷卻後變回金屬。': 'Liquid metal at 1650°C. Turns back into metal as it cools.',
    '硝化甘油': 'Nitroglycerin',
    '極不穩定。受熱、通電或從高處落下撞擊都會爆炸。': 'Extremely unstable. Heat, electricity or a long fall will set it off.',
    '水泥': 'Cement',
    '緩慢流動的泥漿，靜置幾秒後硬化成石頭。': 'Slow-flowing slurry that hardens into stone after sitting for a few seconds.',
    '水銀': 'Mercury',
    '常溫下的液態金屬，非常重又導電，沙子和石頭都會浮在它上面。': 'A metal that is liquid at room temperature. Very heavy and conductive. Sand and gravel float on it.',
    '蠟油': 'Melted wax',
    '蒸氣': 'Steam',
    '熱騰騰的水蒸氣，冷卻後凝結成雨。': 'Hot water vapor that condenses into rain as it cools.',
    '煙': 'Smoke',
    '燃燒產生的煙，過一陣子就會消散。': 'Comes from burning things and fades after a while.',
    '氫氣': 'Hydrogen',
    '最輕的氣體，遇火劇烈燃燒並生成水蒸氣。': 'The lightest gas. Burns violently and turns into steam.',
    '冷霧': 'Cold vapor',
    '雲': 'Cloud',
    '飄在空中會下雨；天氣夠冷就下雪，偶爾還會打雷。': 'Drifts and rains, or snows if it is cold enough. Sometimes makes lightning.',
    '牆壁': 'Wall',
    '堅不可摧也不導熱，什麼都擋得住。': 'Indestructible and heatproof. Nothing gets through.',
    '石頭': 'Stone',
    '堅固的岩石，1100°C 以上熔成熔岩。': 'Solid rock. Melts into lava above 1100°C.',
    '金屬': 'Metal',
    '良好的電與熱導體，接上電池試試看。1450°C 熔化。': 'Conducts heat and electricity well. Try connecting a battery. Melts at 1450°C.',
    '木頭': 'Wood',
    '260°C 起火，燒完留下餘燼。': 'Catches fire at 260°C and leaves embers.',
    '玻璃': 'Glass',
    '透明又耐酸，最適合做容器。': 'Clear and acid-proof. Ideal for containers.',
    '冰': 'Ice',
    '-15°C 的冰塊，融化時會吸收周圍的熱。': 'Ice at -15°C. Absorbs heat from its surroundings as it melts.',
    '引信': 'Fuse',
    '沿著路徑穩定燃燒，用來點燃遠處的炸藥。': 'Burns steadily along its path. Use it to set off distant explosives.',
    'C4 炸藥': 'C4',
    '威力強大的塑膠炸藥，需要高溫或電流引爆。': 'A powerful plastic explosive. Needs high heat or electricity to go off.',
    '蠟': 'Wax',
    '62°C 融成蠟油，蠟油能慢慢燃燒。在蠟柱頂端點火，就是一根蠟燭。': 'Melts at 62°C, and the melted wax burns slowly. Light the top of a column to make a candle.',
    '火焰': 'Fire',
    '點燃可燃物。畫在木頭或油上會直接點火。': 'Ignites anything flammable. Draw it on wood or oil to light them.',
    '電流': 'Electricity',
    '畫在導體上讓它通電；畫在空中只會閃一下。': 'Draw it on a conductor to send a current. In the air it only flashes.',
    '電池': 'Battery',
    '持續向相鄰的導體送出電流脈衝。': 'Keeps sending pulses of current into neighboring conductors.',
    '加熱器': 'Heater',
    '恆溫 1000°C 的熱源。': 'A heat source fixed at 1000°C.',
    '冷卻器': 'Cooler',
    '恆溫 -150°C 的冷源。': 'A cold source fixed at -150°C.',
    '種子': 'Seed',
    '落在泥土上會發芽，長成一棵樹。': 'Sprouts on dirt and grows into a tree.',
    '藤蔓': 'Vine',
    '吸收相鄰的水分並向外生長。': 'Absorbs nearby water and spreads.',
    '樹葉': 'Leaf',
    '樹冠上的葉子，非常易燃。': 'Leaves from a treetop. Highly flammable.',
    '魚': 'Fish',
    '在水裡游來游去。離水太久、水太燙或觸電都會死。': 'Swims around in water. Dies if it is out of water too long, too hot or electrocuted.',
    '螢火蟲': 'Firefly',
    '在空中飛舞，一閃一閃發光。': 'Flutters through the air, blinking.',
    '病毒': 'Virus',
    '把碰到的東西變成病毒。高溫或極低溫能消滅它並恢復原狀。': 'Turns whatever it touches into virus. High heat or extreme cold kills it and restores the original.',
    '螞蟻': 'Ant',
    '在泥土和沙子裡挖地道，把挖出來的土搬到地面堆成蟻丘。': 'Digs tunnels in dirt and sand, and carries the soil up to build an anthill.',
    '樹苗': 'Sapling',
    '複製器': 'Cloner',
    '記住第一個碰到的元素，然後不斷複製它。': 'Remembers the first element it touches and keeps copying it.',
    '虛空': 'Void',
    '吞噬碰到的一切。': 'Swallows everything it touches.',
    '黑洞': 'Black hole',
    '把周圍的物質吸過來，繞成一圈吸積盤之後吞掉。點一個點就夠了。': 'Pulls matter into a spinning disk, then swallows it. A single dot is enough.',

    // ── 反應圖鑑 ──
    '尚未發現': 'Undiscovered',
    '反應圖鑑　{n} / {total}': 'Reactions  {n} / {total}',
    '重設圖鑑': 'Reset collection',
    '再按一次確認重設': 'Click again to confirm',
    '沸騰': 'Boiling',
    '水加熱到 100°C 變成蒸氣。': 'Water turns to steam at 100°C.',
    '把水加熱看看': 'Try heating water',
    '結冰': 'Freezing',
    '水降到 0°C 以下會結冰。': 'Water freezes below 0°C.',
    '讓水變得很冷': 'Make water very cold',
    '降雨': 'Rainfall',
    '蒸氣冷卻後凝結成水滴落下。': 'Steam cools, condenses and falls as drops.',
    '蒸氣升空之後呢？': 'What happens after steam rises?',
    '熔岩凝固': 'Lava hardens',
    '熔岩冷卻成堅硬的石頭。': 'Lava cools into solid stone.',
    '讓熔岩冷下來': 'Cool some lava down',
    '岩石熔化': 'Melting rock',
    '石頭在 1100°C 熔成熔岩。': 'Stone melts into lava at 1100°C.',
    '極高溫的石頭': 'Very, very hot stone',
    '沙子在 1300°C 熔成玻璃。': 'Sand melts into glass at 1300°C.',
    '沙子加上大量熱': 'Sand plus a lot of heat',
    '閃電熔岩管': 'Fulgurite',
    '閃電擊中沙子，瞬間形成玻璃。': 'Lightning strikes sand and instantly makes glass.',
    '閃電遇上沙地': 'Lightning meets sand',
    '金屬在 1450°C 熔化。': 'Metal melts at 1450°C.',
    '金屬加上極高溫': 'Metal plus extreme heat',
    '鋁熱反應': 'Thermite reaction',
    '鋁熱劑燃燒到 2800°C，留下熔融金屬。': 'Thermite burns at 2800°C and leaves molten metal.',
    '點燃鋁熱劑（不容易）': 'Ignite thermite (not easy)',
    '通電': 'Live wire',
    '電池讓導體帶電。': 'A battery sends current through a conductor.',
    '電池旁邊放金屬': 'Put metal next to a battery',
    '電解': 'Electrolysis',
    '電流通過水，冒出氫氣泡泡。': 'Current passes through water and hydrogen bubbles out.',
    '讓水通電': 'Run electricity through water',
    '氫氣燃燒': 'Burning hydrogen',
    '氫氣燃燒後生成水蒸氣。': 'Hydrogen burns and turns into steam.',
    '點燃氫氣': 'Ignite hydrogen',
    '爆炸': 'Explosion',
    '轟！': 'Boom!',
    '點燃火藥': 'Light some gunpowder',
    '連鎖反應': 'Chain reaction',
    '一瞬間超過 25 次爆炸。': 'More than 25 explosions at once.',
    '大量的炸藥': 'A lot of explosives',
    '撞擊引爆': 'Impact detonation',
    '硝化甘油從高處落下就爆炸了。': 'Nitroglycerin fell from a height and exploded.',
    '讓硝化甘油自由落體': 'Let nitroglycerin fall',
    '引信沿著路徑燃燒。': 'The fuse burns along its path.',
    '點燃引信': 'Light a fuse',
    '木頭燒完留下發光的餘燼。': 'Burned wood leaves glowing embers.',
    '燒木頭': 'Burn wood',
    '發芽': 'Sprouting',
    '種子在泥土上發芽了。': 'A seed sprouted on dirt.',
    '種子加泥土': 'Seeds plus dirt',
    '大樹': 'Full-grown tree',
    '種子長成了一棵樹。': 'A seed grew into a tree.',
    '耐心等待發芽': 'Be patient after it sprouts',
    '吸水': 'Thirsty vine',
    '藤蔓吸收水分生長。': 'Vines absorb water and grow.',
    '藤蔓碰到水': 'Vines touching water',
    '溶解': 'Dissolving',
    '鹽溶進水裡變成鹽水。': 'Salt dissolves in water to make salt water.',
    '鹽加水': 'Salt plus water',
    '融雪鹽': 'Road salt',
    '鹽讓冰雪融化。': 'Salt melts ice and snow.',
    '鹽撒在冰上': 'Sprinkle salt on ice',
    '曬鹽': 'Making salt',
    '鹽水蒸發後留下鹽。': 'Salt water evaporates and leaves salt.',
    '把鹽水煮乾': 'Boil salt water dry',
    '急速冷凍': 'Flash freeze',
    '液態氮瞬間凍結了水。': 'Liquid nitrogen froze water instantly.',
    '液態氮加水': 'Liquid nitrogen plus water',
    '腐蝕': 'Corrosion',
    '酸液溶解了物質。': 'Acid dissolved something.',
    '酸液碰到東西': 'Acid touching something',
    '凝固': 'Setting cement',
    '水泥靜置後硬化成石頭。': 'Cement hardens into stone when left alone.',
    '倒水泥然後等待': 'Pour cement and wait',
    '複製': 'Cloning',
    '複製器開始複製它碰到的元素。': 'The cloner started copying what it touched.',
    '讓東西碰到複製器': 'Let something touch a cloner',
    '虛空吞噬了一切。': 'The void swallowed it all.',
    '把東西丟進虛空': 'Drop something into the void',
    '感染': 'Infection',
    '病毒開始擴散……': 'The virus is spreading…',
    '放出病毒': 'Release the virus',
    '消毒': 'Disinfection',
    '溫度殺死了病毒，物質恢復原狀。': 'Temperature killed the virus and restored the material.',
    '加熱或冷凍被感染的東西': 'Heat or freeze something infected',
    '煮熟': 'Cooked',
    '魚被燙熟了。': 'The fish got cooked.',
    '熱水裡的魚': 'Fish in hot water',
    '觸電': 'Electrocution',
    '魚觸電了。': 'The fish got a shock.',
    '讓有魚的水通電': 'Electrify water with fish in it',
    '煙火在夜空綻放。': 'A firework bursts in the night sky.',
    '點燃煙火': 'Light a firework',
    '雷擊': 'Lightning strike',
    '召喚了一道閃電。': 'You called down a bolt of lightning.',
    '使用閃電工具': 'Use the Lightning tool',
    '事件視界': 'Event horizon',
    '黑洞把周圍的物質捲成一圈吸積盤。': 'A black hole spins nearby matter into an accretion disk.',
    '放一顆黑洞在沙堆旁': 'Put a black hole next to a pile of sand',
    '人造雨': 'Rainmaker',
    '雲下雨了。': 'The cloud started raining.',
    '畫一朵雲': 'Draw a cloud',
    '水循環': 'Water cycle',
    '湖水被太陽曬成蒸氣，升到高空凝結成雲。': 'The sun turned lake water to vapor, which rose and formed a cloud.',
    '白天的太陽加上一片湖': 'Daytime sun plus a lake',
    '降雪': 'Snowfall',
    '天氣夠冷，雲改下雪了。': 'It got cold enough for the cloud to snow.',
    '讓雲變冷': 'Make a cloud cold',
    '蟻丘': 'Anthill',
    '螞蟻把挖出來的土堆成了蟻丘。': 'Ants piled the soil they dug into an anthill.',
    '把螞蟻放在泥土上': 'Put ants on dirt',
    '蠟燭': 'Candle',
    '蠟油燃燒著，慢慢融化下面的蠟。': 'Melted wax burns and slowly melts the wax below.',
    '在蠟的頂端點火': 'Light the top of some wax',
    '把物質吸到半空中。': 'You pulled matter into the air.',
    '使用引力工具': 'Use the Gravity tool',

    // ── 場景 ──
    '火山谷': 'Volcano Valley',
    '火山正在噴發，熔岩會慢慢流向森林和湖泊。': 'The volcano is erupting. Lava slowly flows toward the forest and lake.',
    '化學實驗室': 'Chemistry Lab',
    '加熱器正在煮水，電解槽冒出氫氣。用「火焰」點燃上方的氫氣看看。': 'A heater boils water and hydrogen bubbles from the electrolysis tank. Try lighting the hydrogen above with Fire.',
    '電路與炸藥': 'Circuits and Explosives',
    '電線中間有個缺口。選「金屬」把它補上，看看會發生什麼事。': 'There is a gap in the wire. Fill it with Metal and see what happens.',
    '煙火之夜': 'Fireworks Night',
    '引信已經點燃，往後靠，好好欣賞。': 'The fuse is lit. Sit back and enjoy the show.',
    '冰與火': 'Ice and Fire',
    '熔岩瀑布砸向冰川。按 H 打開熱成像看溫度怎麼流動。': 'A lava fall crashes into a glacier. Press H for the thermal view and watch the heat move.',
    '森林': 'Forest',
    '平靜的森林與小木屋。試試閃電工具，或在油桶旁邊點火。': 'A quiet forest with a cabin. Try the Lightning tool, or start a fire near the oil barrel.',
    '瀑布': 'Waterfall',
    '泉水由複製器源源不絕地湧出，多餘的水流進右下角的虛空。': 'Cloners feed an endless spring. Extra water drains into the void at the bottom right.',
    '螞蟻農場': 'Ant Farm',
    '玻璃箱裡的螞蟻會挖出地道，把土堆到上面。等個一分鐘再回來看。': 'Ants in the glass tank dig tunnels and pile soil on top. Check back in a minute.',
    '燭光晚餐': 'Candlelight Dinner',
    '蠟燭會慢慢燒短，融化的蠟油沿著燭身流下來。試試把燭台推倒（引力工具）。': 'The candles slowly burn down and wax drips along their sides. Try knocking over the candlesticks with the Gravity tool.',
    '沙漏': 'Hourglass',
    '經典沙漏。試著用加熱工具把它熔掉，或用炸彈炸開。': 'A classic hourglass. Try melting it with the Heat tool, or blow it open with a bomb.',
    '空白畫布': 'Blank Canvas',
    '從零開始。右側選元素，按住滑鼠左鍵畫，右鍵擦除。': 'Start from scratch. Choose an element, hold the left button to draw and the right button to erase.',
    '載入場景會取代目前的畫面，可以用 Ctrl+Z 復原。': 'Loading a scene replaces the current canvas. Press Ctrl+Z to undo.',

    // ── 任務 ──
    '任務　{n} / {total}': 'Challenges  {n} / {total}',
    '每一關只能用指定的元素和工具。開始任務會取代目前的畫面，可以用 Ctrl+Z 回到原本的畫面。': 'Each level only allows certain elements and tools. Starting one replaces the current canvas. Press Ctrl+Z to go back.',
    '限時 {t} 秒': '{t} s limit',
    '最佳 {t} 秒': 'Best {t} s',
    '時間到了。': 'Time is up.',
    '森林救火隊': 'Forest Firefighter',
    '撲滅所有火焰，並保住至少 35% 的森林。': 'Put out every fire and save at least 35% of the forest.',
    '先在火勢前方鋪一道水或雪當防火線，再回頭滅火。': 'Lay a firebreak of water or snow ahead of the fire, then go back and put it out.',
    '森林燒掉太多了。': 'Too much of the forest burned down.',
    '森林只剩 {p}%': 'Only {p}% of the forest is left',
    '火勢 {n} 格 · 森林保留 {p}%': 'Fire: {n} cells · Forest left: {p}%',
    '黑曜石工廠': 'Obsidian Factory',
    '90 秒內做出 400 格石頭。': 'Make 400 cells of stone within 90 seconds.',
    '熔岩自己冷卻太慢了。把水倒在熔岩上，冷卻得快多了。': 'Lava cools too slowly on its own. Pour water on it to speed things up.',
    '石頭 {n} / 400': 'Stone {n} / 400',
    '接通電路': 'Close the Circuit',
    '只用金屬，讓電流繞過高牆，引爆碉堡裡的 C4。': 'Using only metal, route the current around the wall and set off the C4 in the bunker.',
    '直線工具拉電線很方便。電線要接到電池旁邊，另一頭要碰到 C4。': 'The Line tool is handy for wires. One end must touch the battery and the other the C4.',
    'C4 還在（{n} 格）': 'C4 left: {n} cells',
    '沙漠綠洲': 'Desert Oasis',
    '在這片沙漠裡種出 3 棵樹。': 'Grow 3 trees in this desert.',
    '種子只會在泥土上發芽，或是在有水的沙子上。': 'Seeds only sprout on dirt, or on sand with water.',
    '長出的樹 {n} / 3': 'Trees grown {n} / 3',
    '煙火大會': 'Fireworks Festival',
    '讓 30 發煙火升空。': 'Launch 30 fireworks.',
    '用引信把一排煙火串起來，一次點燃。': 'Link a row of fireworks with a fuse and light them all at once.',
    '升空 {n} / 30': 'Launched {n} / 30',
    '冰河時期': 'Ice Age',
    '把整座湖凍成冰，水要剩不到 5%。': 'Freeze the whole lake until no more than 5% of the water is left.',
    '冷卻器丟進湖裡會一直吸熱；液態氮倒在湖面上最快。這裡的氣溫是 -15°C。': 'Coolers in the lake keep absorbing heat. Liquid nitrogen on the surface is fastest. The air here is -15°C.',
    '剩下的水 {p}%': 'Water left: {p}%',
    '病毒爆發': 'Virus Outbreak',
    '120 秒內消滅所有病毒。': 'Destroy all of the virus within 120 seconds.',
    '病毒怕高溫也怕極低溫。被感染的東西消毒後會恢復原狀。': 'The virus dies in high heat and extreme cold. Infected material returns to normal once disinfected.',
    '病毒 {n} 格': 'Virus: {n} cells',
    '玻璃工匠': 'Glassmaker',
    '把沙子燒成 300 格玻璃。': 'Turn sand into 300 cells of glass.',
    '沙子要到 1300°C 才會熔化。閃電、鋁熱劑和熔岩都夠熱。': 'Sand only melts at 1300°C. Lightning, thermite and lava are all hot enough.',
    '玻璃 {n} / 300': 'Glass {n} / 300',
    '黑洞清道夫': 'Black Hole Cleanup',
    '用黑洞吸走 90% 的沙子、碎石和水。': 'Use black holes to remove 90% of the sand, gravel and water.',
    '黑洞放在沙堆底部，沙子會自己一直滑進去。剩下的零星沙堆再補幾顆黑洞。': 'Put a black hole at the bottom of a pile and the sand slides in by itself. Add a few more for the leftovers.',
    '還剩 {p}%': '{p}% left',

    // ── 存檔 ──
    '存檔 {n}': 'Slot {n}',
    '存檔 {n} 的縮圖': 'Thumbnail of slot {n}',
    '空的欄位': 'Empty slot',
    '覆寫': 'Overwrite',
    '存到這裡': 'Save here',
    '讀取': 'Load',
    '刪除': 'Delete',
    '匯出成檔案': 'Export to file',
    '從檔案匯入': 'Import from file',
    '存檔只保存在這個瀏覽器裡。想換電腦玩，就用「匯出成檔案」。': 'Saves are kept in this browser only. To move to another computer, use Export to file.',
    '已存到存檔 {n}': 'Saved to slot {n}',
    '已讀取存檔 {n}': 'Loaded slot {n}',
    '失敗：{msg}': 'Failed: {msg}',
    '匯出失敗：{msg}': 'Export failed: {msg}',
    '匯入失敗：{msg}': 'Import failed: {msg}',
    '已匯入「{name}」': 'Imported "{name}"',
    '已儲存「{name}」': 'Saved "{name}"',
    '上一個儲存視窗還開著，請稍後再試': 'Another save window is still open. Try again later',
    '這裡無法儲存檔案': 'Files cannot be saved here',
    '這個檢視模式不支援下載檔案': 'This view does not support downloads',
    '不是像素煉金術的存檔': 'This is not a Pixel Alchemy save',
    '存檔資料不完整': 'The save data is incomplete',
    '這個瀏覽器無法解壓縮存檔': 'This browser cannot decompress the save',
    '瀏覽器的儲存空間已滿或被封鎖': 'Browser storage is full or blocked',
    '這個欄位是空的': 'This slot is empty',
    '檔案內容不是有效的 JSON': 'The file is not valid JSON',

    // ── 截圖與設定 ──
    '目前畫面的截圖': 'Screenshot of the current canvas',
    '儲存 PNG': 'Save PNG',
    '也可以在圖片上按右鍵另存。': 'You can also right-click the image to save it.',
    '解析度': 'Resolution',
    '小 256×144': 'Small 256×144',
    '中 384×216': 'Medium 384×216',
    '大 512×288': 'Large 512×288',
    '邊界': 'Edges',
    '掉出畫面': 'Open',
    '光暈強度': 'Bloom strength',
    '音量': 'Volume',
    '繪圖引擎：WebGL（含多層光暈）。解析度越大越細緻，但也越吃效能。': 'Renderer: WebGL (with layered bloom). Higher resolutions show more detail but need more processing power.',
    '繪圖引擎：Canvas 2D（瀏覽器不支援 WebGL，光暈已停用）。解析度越大越細緻，但也越吃效能。': 'Renderer: Canvas 2D (no WebGL support, bloom is off). Higher resolutions show more detail but need more processing power.',

    // ── 提示訊息 ──
    '沒有可以復原的步驟': 'Nothing to undo',
    '解析度已改變，無法復原': 'Cannot undo after changing the resolution',
    '已復原': 'Undone',
    '這個任務不能用這個工具': 'This tool is not allowed in this challenge',
    '這個任務不能用「{name}」': '{name} is not allowed in this challenge',
    '任務重新開始': 'Challenge restarted',
    '畫面已清空，按 Ctrl+Z 可以復原': 'Canvas cleared. Press Ctrl+Z to undo',
    '天氣：{name}': 'Weather: {name}',
    '晴天': 'Clear',
    '下雨': 'Rain',
    '下雪': 'Snow',
    '已選取：<b>{name}</b>': 'Selected: <b>{name}</b>',
  };

  PA.HELP_EN = `<h4>Mouse and touch</h4>
    <div class="keys">
      <span><kbd>Left</kbd></span><span>Use the current tool (the brush by default)</span>
      <span><kbd>Right</kbd></span><span>Erase</span>
      <span><kbd>Middle</kbd></span><span>Pick an element from the canvas</span>
      <span><kbd>Wheel</kbd></span><span>Change brush size</span>
    </div>
    <h4>Keyboard</h4>
    <div class="keys">
      <span><kbd>Space</kbd></span><span>Pause / resume</span>
      <span><kbd>.</kbd> <kbd>F</kbd></span><span>Pause and step one frame</span>
      <span><kbd>1</kbd>–<kbd>0</kbd> <kbd>-</kbd> <kbd>I</kbd></span><span>Switch tools</span>
      <span><kbd>[</kbd> <kbd>]</kbd></span><span>Smaller / larger brush</span>
      <span><kbd>H</kbd> <kbd>B</kbd> <kbd>M</kbd></span><span>Thermal view, bloom, sound</span>
      <span><kbd>Ctrl</kbd>+<kbd>Z</kbd></span><span>Undo</span>
      <span><kbd>Delete</kbd></span><span>Clear the canvas (restarts the level during a challenge)</span>
      <span><kbd>/</kbd></span><span>Search elements. Press Enter to choose the first result</span>
    </div>
    <h4>Things to try</h4>
    <ul class="recipes">
      <li>Pour <b>lava</b> into <b>water</b>: it cools into stone and gives off clouds of steam</li>
      <li>Strike <b>sand</b> with <b>lightning</b> to leave a glassy fulgurite</li>
      <li>Connect a <b>battery</b> to <b>C4</b> with a <b>metal</b> wire</li>
      <li>Run electricity through <b>salt water</b> to make <b>hydrogen</b>, then light it</li>
      <li>Scatter <b>seeds</b> on <b>dirt</b>, wait for trees to grow, then start a fire</li>
      <li>Pour <b>nitroglycerin</b> from a great height</li>
      <li>Put <b>thermite</b> on a <b>metal</b> plate and ignite it with the Heat tool</li>
      <li>Lift a whole pool of water with the <b>Gravity</b> tool, then let go</li>
      <li>Draw a ring of <b>virus</b>, then disinfect it with the <b>Heat</b> tool</li>
      <li>Place a <b>black hole</b> beside a sand pile and watch the sand form an accretion disk</li>
      <li>Put <b>ants</b> on <b>dirt</b> and you will soon have an ant farm</li>
      <li>Stack a column of <b>wax</b> and light the top with <b>fire</b> to make a candle</li>
      <li>Set the sky to <b>Cycle</b>: the daytime sun dries up lakes, and the vapor forms <b>clouds</b> that rain</li>
    </ul>`;

  // ?lang=en 或 ?lang=zh 可以指定語言；其次是玩家上次的選擇，最後看瀏覽器語言
  function detect() {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'zh') return q;
    const saved = PA.store.get('lang', null);
    if (saved === 'en' || saved === 'zh') return saved;
    return /^zh\b/i.test(navigator.language || '') ? 'zh' : 'en';
  }

  PA.lang = detect();

  // 翻譯；{name} 會換成 params.name。查不到的字串原樣顯示
  PA.tr = function (key, params) {
    let s = PA.lang === 'en' && EN[key] != null ? EN[key] : key.replace(/\|\w+$/, '');
    if (params) s = s.replace(/\{(\w+)\}/g, (m, k) => (params[k] != null ? params[k] : m));
    return s;
  };

  // index.html 裡寫死的文字：啟動時記住中文原文，之後切換語言時逐一替換
  const HAN = /[\u4e00-\u9fff]/;
  const ATTRS = ['title', 'aria-label', 'placeholder'];
  const fixed = [];

  PA.collectStatic = function () {
    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const src = el.innerHTML;
      fixed.push(() => (el.innerHTML = PA.tr(src)));
    });
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const src = node.data;
      if (!HAN.test(src) || node.parentElement.closest('script, style, [data-i18n-html]')) continue;
      const key = src.trim();
      fixed.push(() => (node.data = src.replace(key, () => PA.tr(key))));
    }
    document.querySelectorAll('body *').forEach((el) => {
      for (const name of ATTRS) {
        const src = el.getAttribute(name);
        if (src && HAN.test(src)) fixed.push(() => el.setAttribute(name, PA.tr(src)));
      }
    });
  };

  PA.applyStatic = function () {
    document.documentElement.lang = PA.lang === 'en' ? 'en' : 'zh-Hant';
    document.title = PA.lang === 'en' ? 'Pixel Alchemy' : '像素煉金術 Pixel Alchemy';
    fixed.forEach((fn) => fn());
  };

  PA.setLang = function (lang) {
    PA.lang = lang;
    PA.store.set('lang', lang);
    // 網址有指定語言的話要拿掉，否則重新整理又會變回去
    try {
      const url = new URL(location.href);
      if (url.searchParams.has('lang')) {
        url.searchParams.delete('lang');
        history.replaceState(null, '', url);
      }
    } catch (e) {}
  };
})(window.PA);
