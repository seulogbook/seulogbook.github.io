# (padrão no nome normalizado, busca na USDA SR28). A primeira que casar vale.
R=r'''
^arroz integral.*cru|rice brown long grain raw
^arroz integral|rice brown long grain cooked
^arroz.*parbo|rice white parboiled cooked unenriched
^arroz tipo.*cru|rice white long grain raw unenriched
^arroz (branco|tipo)|20445
^(aveia|farinha de aveia)|cereals oats regular quick not fortified dry
^granola|08037
^pao (de )?forma branco|^pao de forma (wickbold|tradicional)|18069
^pao frances|^pao trigo frances|^torrada pao|bread french vienna sourdough
^(pao integral|pao de forma integral|pao trigo forma integral)|18075
^pao sirio integral|18042
^pao sirio|bread pita white unenriched
^pao bisnag|^pao trigo sovado|rolls dinner egg
^pao hamb|rolls hamburger hotdog plain
^pao aveia|bread oat bran -toasted -reduced
^pao milho forma|bread cornbread dry mix prepared
^cuscuz de milho|20422 ~
^macarrao integral|20125
^macarrao cozido|pasta cooked unenriched without salt
^macarrao trigo cru$|pasta dry unenriched
^macarrao trigo cru com ovos|noodles egg dry unenriched
^macarrao instant|soup ramen noodle beef dry ~
^quinoa|quinoa cooked
^farinha (de )?trigo|20081
^farinha de arroz|rice flour white unenriched
^farinha de centeio|rye flour dark
^farinha de rosca|bread crumbs dry grated plain
^(farinha de mandioca|farinha de puba)|cassava raw ~
^(tapioca goma|tapioca, goma|fecula|polvilho doce)|tapioca pearl dry
^(farinha de milho|milho fuba|creme de milho)|cornmeal degermed unenriched yellow
^polenta|20422 ~
^milho verde cozido|corn sweet yellow cooked boiled drained without salt -frozen
^milho verde cru|corn sweet yellow raw
^milho verde enlat|corn sweet yellow canned drained
^milho amido|^cremogema|cornstarch
^pipoca.*(micro)|snacks popcorn microwave regular butter flavor
^pipoca com oleo|42259
^pipoca|19034
^(biscoito cream|bolacha (cream|agua)|biscoito salgado cream)|18228
^biscoito de arroz|19816
^(biscoito (doce )?maisena|biscoito maria|biscoito doce maisena)|cookies animal crackers
^(biscoito (doce )?recheado|biscoito (oreo|passa))|cookies chocolate sandwich creme filling regular
^(wafer|biscoito doce wafer)|cookies vanilla wafers higher fat
^cookies|cookies chocolate chip commercially prepared regular higher fat unenriched
^couscous marroq|couscous cooked
^torrada integral|18222
^feijao preto cozido|beans black mature cooked boiled without
^feijao preto cru|beans black mature raw
^feijao carioca cozido|beans pinto mature cooked boiled without
^feijao (carioca|jalo|rajado) cru|beans pinto mature raw
^feijao (jalo|rajado) cozido|beans pinto mature cooked boiled without
^feijao branco cozido|beans white mature cooked boiled without
^feijao fradinho cozido|cowpeas common mature cooked boiled without
^feijao fradinho cru|cowpeas common mature raw
^feijao (rosinha|roxo) cozido|beans kidney red mature cooked boiled without
^feijao (rosinha|roxo) cru|beans kidney red mature raw
^lentilha cozida|lentils mature cooked boiled without
^lentilha crua|lentils raw -sprouted -pink
^grao de bico cozido|chickpeas mature cooked boiled without
^grao de bico cru|chickpeas mature raw
^guandu cru|pigeon peas mature raw
^ervilha cozida|peas green cooked boiled drained without -frozen
^ervilha em vagem|11300
^ervilha enlat|11308
^soja cozida|soybeans mature cooked boiled without
^soja farinha|16115
^soja queijo|tofu raw regular calcium
^(leite de soja|soja extrato soluvel natural)|soymilk original vanilla unfortified
^edamame|edamame frozen prepared
^tremoco cru|lupins mature raw
^tremoco|lupins mature cooked without
^amendoim (grao )?cru|peanuts all types raw
^amendoim torrado|16390
^(pasta|manteiga) de amendoim|peanut butter smooth style without salt
^pacoca|^pe de moleque|19148
^(file mignon|carne bovina file).*cru|beef tenderloin steak lean only 0 raw choice trimmed
^(file mignon|carne bovina file)|23628
^carne moida magra|23560
^carne moida comum|23575
^(hamburguer caseiro|hamburguer bovino (frito|grelh|congel))|beef ground 80% lean 20% patty cooked broiled
^hamburguer bovino cru|beef ground 80% lean 20% raw
^(figado bovino|carne bovina figado grelh)|13327
^carne bovina figado cru|beef variety liver raw
^carne bovina lingua cozida|beef variety tongue cooked simmered
^carne bovina lingua crua|beef variety tongue raw
^carne bovina bucho cozido|beef variety tripe cooked simmered
^carne bovina bucho cru|beef variety tripe raw
^carne bovina (charque|seca) cozid|beef cured dried
^carne bovina (charque|seca) cru|beef cured dried
^(coxao mole|patinho|carne bovina (patinho|coxao mole)) .*grelh|^patinho grelh|23621
^(patinho|carne bovina (coxao|lagarto|patinho)).*(coz)|13411
^carne bovina (patinho|coxao|lagarto).*(cru)|beef round top steak lean only 0 raw choice
^(alcatra|maminha|carne bovina (miolo de alcatra|maminha)).*grelh|beef top sirloin steak lean only 0 cooked broiled choice
^carne bovina (miolo de alcatra|maminha).*cru|23625
^(picanha|carne bovina picanha com).*grelh|13932
^carne bovina picanha sem.*grelh|beef top sirloin steak lean only 0 cooked broiled choice
^carne bovina picanha.*cru|23625
^(contrafile|carne bovina (contra file|capa de contra file)).*(grelh|milan)|23630
^carne bovina (contra file|capa de contra file).*cru|23627
^(costela bovina|carne bovina costela).*ass|13829
^carne bovina costela cru|13827
^(acem|carne bovina (acem|paleta|cupim|peito|flanco|fraldinha)).*(coz|assad)|beef chuck arm pot roast lean only 0 cooked braised choice
^carne bovina (acem|paleta|cupim|peito|flanco|fraldinha).*cru|23612
^(musculo|carne bovina musculo).*coz|13228
^carne bovina musculo.*cru|13227
^carne bovina almond.*cru|beef ground 80% lean 20% raw
^carne bovina almond|beef ground 80% lean 20% patty cooked broiled
^(peito de frango grelh|frango peito sem pele grelh)|05064
^(peito de frango cozido|frango peito sem pele cozido|frango desfiado)|chicken broilers breast meat only cooked stewed
^(peito de frango cru|frango peito sem pele cru)|05062
^frango peito com pele ass|chicken broilers breast skin cooked roasted
^frango peito com pele cru|chicken broilers breast skin raw
^(coxa de frango assada|frango coxa sem pele cozida)|chicken broilers drumstick meat only cooked roasted
^frango coxa com pele assada|chicken broilers drumstick skin cooked roasted
^frango coxa.*crua|chicken broilers drumstick meat only raw
^(sobrecoxa|frango sobrecoxa).*assada|chicken broilers thigh meat only cooked roasted
^frango sobrecoxa.*crua|chicken broilers thigh meat only raw
^asa de frango|chicken broilers wing skin cooked roasted
^frango asa.*crua|chicken broilers wing skin raw
^(frango inteiro assado|frango inteiro sem pele (ass|coz)|frango caipira)|05013
^frango inteiro|chicken broilers meat only raw -breast -leg -wing -thigh -drumstick -light -dark -back -neck
^(file de frango empan|nuggets|empanado de frango|frango file a milan)|22975
^(coracao de frango|frango coracao grelh)|chicken heart all classes cooked simmered
^frango coracao cru|chicken heart all classes raw
^figado de frango|chicken liver all classes cooked simmered
^frango figado cru|chicken liver all classes raw
^(peito de peru|peru congelado ass)|05220
^peru congelado cru|turkey whole breast meat only raw
^(lombo suino|porco lombo ass)|pork fresh loin tenderloin lean only cooked roasted
^porco lombo cru|pork fresh loin tenderloin lean only raw
^(pernil|porco pernil ass)|pork fresh leg ham whole lean only cooked roasted
^porco pernil cru|pork fresh leg ham whole lean only raw
^(costela suina|porco costela ass)|pork fresh spareribs lean fat cooked braised
^porco costela crua|pork fresh spareribs lean fat raw
^porco bisteca (frita|grel)|10038
^porco bisteca crua|10036
^(bacon frito|bacon defum|toucinho frito)|pork cured bacon cooked baked
^toucinho cru|pork cured bacon unprepared
^linguica (calab)|sausage smoked link pork beef
^linguica.*frango|sausage chicken turkey
^linguica.*crua|sausage italian pork raw
^linguica|sausage italian pork cooked
^(presunto|apresuntado)|ham sliced regular 11% fat
^salame|salami cooked beef pork
^mortadela|bologna beef pork
^salsicha|07950
^tilapia|fish tilapia cooked dry heat
^(file de merluza|merluza file (ass|frito)|pescada (grelh|branca frita|file frito|file mol)|abadejo.*(ass|coz|grel))|fish whiting mixed cooked dry heat
^(merluza file cru|pescad.*cru|abadejo.*cru)|fish whiting mixed raw
^salmao.*(grelh)|fish salmon atlantic farmed cooked dry heat
^salmao.*(cru)|fish salmon atlantic farmed raw
^atum (em conserva agua|em lata cons)|15121
^atum (em conserva oleo|conserva)|15119
^atum fresco grelh|fish tuna fresh yellowfin cooked dry heat
^atum fresco cru|fish tuna fresh yellowfin raw
^sardinha (em|conserva)|fish sardine atlantic canned oil drained bone
^sardinha.*(assada|frita|inteira)|fish sardine atlantic canned oil drained bone
^bacalhau|fish cod atlantic dried salted ~
^linguad|fish flatfish flounder sole cooked dry heat
^(cacao).*(coz|frita)|15096
^cacao|fish shark mixed raw
^corvina.*(ass|coz)|fish croaker atlantic cooked breaded fried
^corvina|fish croaker atlantic raw
^pintado (ass|grelh)|fish catfish channel farmed cooked dry heat
^pintado|fish catfish channel farmed raw
^(camarao.*(coz|frito))|crustaceans shrimp mixed cooked moist heat may
^camarao rio.*cru|crustaceans shrimp mixed raw may
^caranguejo|crustaceans crab blue cooked moist heat
^polvo|mollusks octopus common cooked moist heat
^lula|mollusks squid mixed cooked fried
^(clara|ovo de galinha clara|albumina)|egg white raw fresh ~
^(gema|ovo de galinha gema)|egg yolk raw fresh
^ovo de codorna|egg quail whole raw
^(ovo frito|ovo de galinha inteiro frito)|egg whole cooked fried
^(ovo inteiro mexido|ovo de galinha mexido|omelete simples|omelete de queijo)|egg whole cooked scrambled
^ovo de galinha inteiro cru|egg whole raw fresh
^ovo |01129
^(leite em po integral|leite de vaca integral po)|milk dry whole without added vitamin
^(leite em po desnat|leite de vaca desnatado po)|milk dry nonfat regular without added vitamin
^(leite semi)|milk reduced fluid 2% milkfat without added vitamin
^leite( zero| uht)? desnat|milk nonfat fluid without added vitamin
^leite( uht)? integral|01211
^leite de cabra|milk goat fluid
^leite condensado|milk canned condensed sweetened
^leite de coco|nuts coconut milk canned
^leite fermentado|yogurt plain skim milk 13
^leite de vaca achoc|milk chocolate fluid commercial whole
^(iogurte grego natural|iogurte tipo grego trad|iogurte grego vigor)|yogurt greek plain whole milk
^(iogurte grego desn|iogurte tipo grego zero|iogurte prot|iogurte yopro|iogurte whey)|yogurt greek plain nonfat
^(iogurte natural desn|vitalin|iogurte nestle molico)|yogurt plain skim milk 13
^(iogurte (sabor|activia))|yogurt fruit low fat 10
^(iogurte natural|kefir|coalhada)|yogurt plain whole milk 8 ~
^queijo minas|cheese fresh queso fresco
^queijo cott|cheese cottage lowfat 2%
^(queijo ricota)|cheese ricotta whole milk
^(queijo mu|queijo mo)|01026
^queijo (prato|cheddar|pasteur)|cheese gouda
^queijo parm|cheese parmesan hard
^(queijo cream|cream cheese|requeijao)|cheese cream -fat -low
^(queijo petit|petit)|yogurt fruit low fat 10
^manteiga com|butter salted -whipped -light
^manteiga sem|butter without salt
^creme de leite|cream fluid light coffee table
^margarina|margarine regular 80% fat composite stick without
^azeite de dende|oil palm -kernel
^azeite|oil olive salad cooking
^oleo de soja|oil soybean salad cooking -hydrogenated -partially
^oleo de canola|04582
^oleo de girassol|oil sunflower linoleic approx 65%
^oleo de milho|oil corn industrial retail all purpose
^oleo de (coco|babacu)|oil coconut
^banha|lard
^(banana da terra|banana pacova)|plantains raw
^banana doce|bananas dehydrated banana powder
^banana|bananas raw
^maca |apples raw skin -without -red -golden -gala -fuji -granny
^pera|pears raw -asian -bartlett -red -green -anjou -bosc
^(laranja.*suco|suco de laranja|tangerina.*suco)|orange juice raw
^laranja|oranges raw all commercial
^(mexerica|tangerina)|tangerines mandarin raw
^mamao (doce|verde)|papayas raw
^mamao|papayas raw
^manga|mangos raw
^abacaxi|pineapple raw all varieties
^melancia|watermelon raw
^melao|melons honeydew raw
^uva passa|raisins seedless
^uva suco|^suco de uva|^suco del|grape juice canned bottled unsweetened without
^uva|grapes red green raw
^morango|strawberries raw
^goiaba (branca|verm)|guavas common raw
^abacate|avocados raw all commercial
^coco |nuts coconut meat raw
^pessego enl|peaches canned heavy syrup solids
^pessego|peaches raw
^ameixa seca|plums dried prunes uncooked
^ameixa (calda|em calda)|plums canned purple heavy syrup solids
^ameixa|plums raw
^kiwi|kiwifruit green raw
^limao|lemon juice raw
^maracuja|09231 ~
^tamara|dates medjool
^damasco|apricots dried sulfured uncooked
^figo enl|figs canned heavy syrup solids
^figo|figs raw
^cereja|cherries sweet raw
^roma|pomegranates raw
^mirtilo|blueberries raw
^framboesa|raspberries raw
^amora|blackberries raw
^acerola crua|acerola west raw
^caqui|persimmons japanese raw
^carambola|carambola raw
^fruta pao|breadfruit raw
^(graviola)|soursop raw
^jaca |jackfruit raw
^tamarindo|tamarinds raw
^(pinha|atemoia)|09321
^pitanga|pitanga raw
^nespera|loquats raw
^alface (cres|lisa)|lettuce green leaf raw
^alface americana|lettuce iceberg raw
^alface roxa|lettuce red leaf raw
^rucula|arugula raw
^agriao|watercress raw
^espinafre (coz|.*refog)|spinach cooked boiled drained without -frozen
^espinafre|new zealand spinach raw
^couve manteiga refog|collards cooked boiled drained without -frozen
^couve (crua|manteiga crua)|collards raw
^couve flor coz|cauliflower cooked boiled drained without -frozen
^couve flor|cauliflower raw -green
^repolho roxo refog|cabbage red cooked boiled drained without
^repolho roxo|cabbage red raw
^repolho|cabbage raw -red -savoy -chinese -swamp -napa
^brocolis coz|broccoli cooked boiled drained without -frozen -chinese -raab
^brocolis|broccoli raw -raab -leaves -stalks -flower
^tomate extrato|tomato products canned paste without salt added
^tomate pure|tomato products canned puree without
^(tomate molho|molho de tomate)|tomato products canned sauce
^tomate|tomatoes red ripe raw year
^pepino|cucumber peel raw
^cenoura coz|carrots cooked boiled drained without -frozen
^cenoura|carrots raw -baby
^beterraba coz|beets cooked boiled drained
^beterraba|beets raw
^abobrinha.*(coz|refog)|squash summer zucchini skin cooked boiled drained without -frozen
^abobrinha|squash summer zucchini skin raw
^berinjela coz|eggplant cooked boiled drained without
^berinjela|eggplant raw
^pimentao verde|peppers sweet green raw
^pimentao amarelo|peppers sweet yellow raw
^pimentao|peppers sweet red raw
^cebolinha|onions spring scallions raw
^cebola|onions raw -spring -welsh -young -sweet
^alho poro|leeks bulb raw
^alho|garlic raw
^vagem coz|beans snap green cooked boiled drained without -frozen
^vagem|beans snap green raw
^quiabo coz|okra cooked boiled drained without -frozen
^quiabo|okra raw
^aspargos|asparagus cooked boiled drained
^cogumelo|mushrooms white raw
^shimeji|mushrooms oyster raw
^shitake|mushrooms shiitake cooked without
^palmito|hearts palm canned
^chuchu coz|chayote cooked boiled drained without
^chuchu|chayote raw
^abobora japonesa|^abobora cabotian coz|squash winter kabocha -all|squash winter butternut cooked baked without
^abobora (coz|moranga ref)|pumpkin cooked boiled drained without
^abobora|pumpkin raw
^quibebe|squash winter butternut cooked baked without
^batata inglesa (coz|saut)|potatoes boiled cooked without skin flesh without
^batata inglesa crua|potatoes flesh skin raw
^(batata frita palito|batata inglesa frita)|11403
^(batata frita (tipo|pring)|batata ruf)|snacks potato chips plain salted
^batata doce (coz)|sweet potato cooked boiled without skin
^batata doce assada|sweet potato cooked baked skin flesh without
^batata doce|sweet potato raw unprepared
^(mandioquinha|batata baroa).*coz|parsnips cooked boiled drained without
^batata baroa|parsnips raw
^mandioca (coz|frita|crua)|cassava raw
^(inhame|cara) coz|yam cooked boiled drained without
^(inhame|cara) cru|yam raw
^rabanete|radishes raw -oriental -white
^nabo|turnips raw
^aipo|celery raw
^acelga|11119
^(almeirao|catalonha|chicoria)|chicory greens raw
^mostarda folha|mustard greens raw
^salsa|parsley fresh
^manjericao|basil fresh
^taioba|taro leaves raw
^castanha do (para|brasil)|nuts brazilnuts dried unblanched
^castanha de caju|nuts cashew dry roasted without
^amendoa|nuts almonds -oil -dry -honey -blanched -butter -paste
^avela|nuts hazelnuts filberts -blanched -dry
^noz(es)? pecan|nuts pecans -dry -oil
^noz|nuts walnuts english
^macadamia|nuts macadamia raw
^pistache|nuts pistachio dry roasted without
^tahine|seeds sesame butter tahini roasted toasted kernels most
^sementes de chia|seeds chia dried
^linhaca|seeds flaxseed
^sementes de girassol|seeds sunflower kernels dried
^sementes de abobora|seeds pumpkin squash kernels dried
^(sementes de gergelim|gergelim)|seeds sesame whole dried
^(pinhao)|nuts pine pinyon dried
^whey protein (conc|blend)|14066
^whey protein|14066
^agua de coco|^coco agua|nuts coconut water
^cerveja|alcoholic beverage beer regular all
^vinho|alcoholic beverage wine table red
^(cachaca|cana aguard)|alcoholic beverage distilled all 80
^acucar (ref|crist)|sugars granulated
^acucar (masc|deme)|sugars brown
^mel |honey
^mel$|honey
^melado|molasses
^geleia (de|diet)|jams preserves
^doce de leite|01225
^chocolate (ao leite|ao leite lacta nestle)|candies milk chocolate -coated
^chocolate amargo|19904
^chocolate meio|19902
^chocolate branco|candies white chocolate
^cacau em po|cocoa dry powder unsweetened -processed
^sorvete.*choco|ice creams chocolate -light -rich
^sorvete|ice creams vanilla -light -rich
^pizza|pizza cheese topping regular crust frozen cooked
^hamburguer sanduiche|fast foods hamburger single patty plain
^maionese|salad dressing mayonnaise regular
^catchup|catsup -low
^mostarda amarela|mustard prepared yellow
^(molho shoyu|shoyu)|soy sauce made wheat shoyu -low -reduced
^molho barb|sauce barbecue
^refrigerante|14400
^coca cola|14400
^guarana |14144
^(cafe preto|cafe coado|cafe infusao)|beverages coffee brewed prepared tap water -decaffeinated
^cafe solu|coffee instant regular powder
^cha verde|beverages tea green brewed regular
^cha |beverages tea black brewed prepared tap
^(bebida isoto|isotonico)|14460
^(energetico)|beverages energy drink red bull
^azeitona preta|09193
^azeitona verde|olives pickled canned bottled green
^nutella|19125
^rapadura|sugars brown
^fermento biol|leavening yeast baker compressed
^(tortilha|wrap)|flour tortilla refrigerated fresh ready-to-bake
^salgadinho dor|tortilla chips nacho flavor
^kitkat|candies kit kat
^snickers|candies snickers bar
^barra de cereal|granola bars soft uncoated plain
^caldo de galinha|05999
^cana caldo|00000
^pinhao|12149
^jilo|11209
^maxixe|11205
^caruru|11003
^feijao broto|11043
^coentro folhas des|02012
^cafe infusao|14209 ~
^cafe po|14214
^caseina|14066
^leite vegetal de amend|almond milk unsweetened shelf stable
^bebida vegetal de amend|almond milk unsweetened shelf stable
^pudim|puddings vanilla ready-to-eat
^croton|18242
^crouton|18242
^bacalhau|15016
'''
