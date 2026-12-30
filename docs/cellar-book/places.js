/* Vineyards and distilleries that fill in by name, to the nearest village: name|region|lat|lon */
const KNOWN = `
Château Margaux|bordeaux|45.045|-0.669
Château Lafite Rothschild|bordeaux|45.225|-0.773
Château Latour|bordeaux|45.186|-0.746
Château Mouton Rothschild|bordeaux|45.214|-0.768
Château Haut-Brion|bordeaux|44.815|-0.608
Château Lynch-Bages|bordeaux|45.202|-0.753
Pétrus|bordeaux|44.927|-0.155
Château Cheval Blanc|bordeaux|44.921|-0.194
Château d’Yquem|bordeaux|44.545|-0.329
Domaine de la Romanée-Conti|burgundy|47.160|4.954
Domaine Leflaive|burgundy|46.947|4.753
Louis Jadot|burgundy|47.030|4.846
Joseph Drouhin|burgundy|47.024|4.839
William Fèvre|chablis|47.815|3.799
Krug|champagne|49.259|4.043
Veuve Clicquot|champagne|49.243|4.050
Louis Roederer|champagne|49.262|4.030
Bollinger|champagne|49.046|4.048
Moët & Chandon|champagne|49.043|3.957
Pol Roger|champagne|49.039|3.955
Marcel Lapierre|beaujolais|46.159|4.679
E. Guigal|nrhone|45.488|4.812
M. Chapoutier|nrhone|45.073|4.833
Château de Beaucastel|srhone|44.110|4.888
Domaine du Vieux Télégraphe|srhone|44.030|4.880
Domaine Huet|loire|47.411|0.800
Trimbach|alsace|48.197|7.317
Domaine Tempier|provence|43.150|5.767
Château d’Esclans|provence|43.500|6.560
Gaja|piedmont|44.725|8.082
Giacomo Conterno|piedmont|44.585|8.000
Vietti|piedmont|44.596|7.972
Pio Cesare|piedmont|44.700|8.035
Antinori|tuscany|43.650|11.190
Sassicaia, Tenuta San Guido|tuscany|43.210|10.570
Biondi-Santi|tuscany|43.040|11.500
Fèlsina|tuscany|43.350|11.460
Allegrini|veneto|45.525|10.880
Tenuta delle Terre Nere|etna|37.870|15.050
Jermann|friuli|45.930|13.480
López de Heredia|rioja|42.577|-2.848
La Rioja Alta|rioja|42.577|-2.850
CVNE|rioja|42.578|-2.852
Marqués de Riscal|rioja|42.514|-2.617
Vega Sicilia|ribera|41.620|-4.280
Dominio de Pingus|ribera|41.620|-4.230
Álvaro Palacios|priorat|41.190|0.775
González Byass|jerez|36.681|-6.141
Quinta do Noval|douro|41.200|-7.540
Taylor’s, Quinta de Vargellas|douro|41.150|-7.320
Egon Müller|mosel|49.700|6.620
J.J. Prüm|mosel|49.927|7.050
Dr. Loosen|mosel|49.930|7.060
Schloss Johannisberg|rheingau|50.000|7.983
Domäne Wachau|wachau|48.395|15.520
Royal Tokaji|tokaj|48.190|21.250
Nyetimber|sussex|50.950|-0.490
Opus One|napa|38.442|-122.410
Robert Mondavi Winery|napa|38.441|-122.409
Stag’s Leap Wine Cellars|napa|38.399|-122.323
Caymus Vineyards|napa|38.455|-122.375
Chateau Montelena|napa|38.602|-122.598
Heitz Cellar|napa|38.492|-122.450
Williams Selyem|sonoma|38.560|-122.860
Ridge Lytton Springs|sonoma|38.645|-122.890
Kistler Vineyards|sonoma|38.440|-122.850
Tablas Creek Vineyard|paso|35.635|-120.850
Au Bon Climat|santabarbara|34.870|-120.280
Domaine Drouhin Oregon|willamette|45.265|-123.055
Domaine Serene|willamette|45.255|-123.060
The Eyrie Vineyards|willamette|45.213|-123.190
Dr. Konstantin Frank|fingerlakes|42.495|-77.170
Hermann J. Wiemer|fingerlakes|42.565|-76.930
Catena Zapata|mendoza|-33.150|-68.915
Zuccardi Valle de Uco|uco|-33.770|-69.150
Concha y Toro|maipo|-33.635|-70.575
Montes|colchagua|-34.620|-71.330
Kanonkop|stellenbosch|-33.855|18.860
Sadie Family Wines|swartland|-33.400|18.750
Penfolds|barossa|-34.520|138.965
Henschke|barossa|-34.580|139.100
Wynns Coonawarra Estate|coonawarra|-37.270|140.845
Leeuwin Estate|margaret|-34.010|115.070
Vasse Felix|margaret|-33.820|115.040
Grosset|clare|-33.985|138.665
Yarra Yering|yarra|-37.690|145.490
Cloudy Bay|marlborough|-41.482|173.880
Felton Road|otago|-45.085|169.150
Craggy Range|hawkes|-39.705|176.900
The Macallan|speyside|57.484|-3.207
Glenfiddich|speyside|57.455|-3.128
Lagavulin|islay|55.636|-6.126
Laphroaig|islay|55.630|-6.152
Ardbeg|islay|55.640|-6.108
Buffalo Trace|kentucky|38.216|-84.870
Maker’s Mark|kentucky|37.647|-85.349
Midleton|cork|51.915|-8.170
Yoichi|hokkaido|43.187|140.790
Château Palmer|bordeaux|45.033|-0.669
Château Pichon Baron|bordeaux|45.176|-0.751
Château Léoville Las Cases|bordeaux|45.158|-0.741
Château Figeac|bordeaux|44.916|-0.190
Domaine Armand Rousseau|burgundy|47.227|4.969
Domaine Faiveley|burgundy|47.139|4.950
Bouchard Père & Fils|burgundy|47.023|4.840
Billecart-Salmon|champagne|49.047|4.020
Ruinart|champagne|49.243|4.052
Taittinger|champagne|49.244|4.046
Perrier-Jouët|champagne|49.043|3.960
Paul Jaboulet Aîné|nrhone|45.071|4.835
Clos des Papes|srhone|44.056|4.832
Domaine Weinbach|alsace|48.140|7.276
Zind-Humbrecht|alsace|48.072|7.258
Mas de Daumas Gassac|languedoc|43.654|3.594
Bruno Giacosa|piedmont|44.758|8.079
Bartolo Mascarello|piedmont|44.611|7.943
Castello Banfi|tuscany|42.980|11.400
Ornellaia|tuscany|43.200|10.590
Fontodi|tuscany|43.535|11.310
Masi|veneto|45.510|10.840
Quintarelli Giuseppe|veneto|45.510|10.970
Pieropan|veneto|45.420|11.245
Ca’ del Bosco|lombardy|45.590|9.940
Bellavista|lombardy|45.590|9.950
Ferrari Trento|trentino|46.035|11.130
Mastroberardino|campania|40.935|14.840
Planeta|sicily|37.620|12.960
Donnafugata|sicily|37.800|12.440
Arnaldo Caprai|umbria|42.910|12.640
Muga|rioja|42.577|-2.849
Marqués de Murrieta|rioja|42.450|-2.390
Clos Mogador|priorat|41.190|0.775
Codorníu|penedes|41.435|1.795
Freixenet|penedes|41.430|1.785
Lustau|jerez|36.690|-6.140
Martín Códax|rias|42.510|-8.800
Graham’s|douro|41.190|-7.540
Niepoort|douro|41.160|-7.620
Blandy’s|madeira|32.648|-16.910
Fritz Haag|mosel|49.913|6.990
Robert Weil|rheingau|50.050|8.090
Dr. Bürklin-Wolf|pfalz|49.460|8.185
Bründlmayer|kamptal|48.500|15.700
Gaia Wines|santorini|36.420|25.480
Château Musar|bekaa|33.830|35.900
Chapel Down|kent|51.030|0.700
Ridgeview|sussex|50.930|-0.120
Far Niente|napa|38.428|-122.415
Silver Oak|napa|38.440|-122.385
Duckhorn Vineyards|napa|38.535|-122.500
Joseph Phelps Vineyards|napa|38.505|-122.430
Schramsberg|napa|38.560|-122.545
Jordan Winery|sonoma|38.650|-122.840
Domaine Carneros|carneros|38.255|-122.350
Ridge Monte Bello|santacruz|37.306|-122.100
Roederer Estate|mendocino|39.110|-123.480
Justin|paso|35.665|-120.900
Sanford|santabarbara|34.620|-120.250
Ponzi Vineyards|willamette|45.360|-122.960
Chateau Ste. Michelle|columbia|46.270|-119.500
Leonetti Cellar|wallawalla|46.040|-118.330
L’Ecole No 41|wallawalla|46.050|-118.560
Barboursville Vineyards|virginia|38.170|-78.280
Mission Hill|okanagan|49.835|-119.605
Inniskillin|niagara|43.220|-79.090
Trapiche|mendoza|-32.980|-68.750
Errázuriz|casablanca|-33.330|-71.400
Klein Constantia|constantia|-34.038|18.413
Hamilton Russell|walkerbay|-34.390|19.240
Seppeltsfield|barossa|-34.490|138.915
d’Arenberg|mclaren|-35.200|138.560
Tyrrell’s|hunter|-32.780|151.270
Moss Wood|margaret|-33.790|115.060
Rippon|otago|-44.690|169.110
Ata Rangi|martinborough|-41.225|175.460
Te Mata Estate|hawkes|-39.680|176.900
The Glenlivet|speyside|57.343|-3.338
The Balvenie|speyside|57.458|-3.128
Aberlour|speyside|57.467|-3.229
Glenfarclas|speyside|57.427|-3.317
Highland Park|islands|58.968|-2.955
Talisker|islands|57.302|-6.356
Tobermory|islands|56.621|-6.070
Isle of Jura|islands|55.834|-5.951
Lochranza|islands|55.700|-5.275
Bowmore|islay|55.757|-6.290
Bruichladdich|islay|55.766|-6.362
Bunnahabhain|islay|55.883|-6.126
Caol Ila|islay|55.855|-6.110
Springbank|campbeltown|55.425|-5.609
Glen Scotia|campbeltown|55.430|-5.604
Glenmorangie|highlands|57.826|-4.077
The Dalmore|highlands|57.689|-4.239
Oban|highlands|56.415|-5.472
Clynelish|highlands|58.024|-3.868
Edradour|highlands|56.701|-3.702
Auchentoshan|lowlands|55.922|-4.439
Glenkinchie|lowlands|55.891|-2.891
Bladnoch|lowlands|54.859|-4.460
Woodford Reserve|kentucky|38.113|-84.812
Wild Turkey|kentucky|38.040|-84.848
Jim Beam|kentucky|37.932|-85.652
Heaven Hill|kentucky|37.800|-85.460
Four Roses|kentucky|37.973|-84.898
Jack Daniel’s|tennessee|35.285|-86.368
George Dickel|tennessee|35.521|-86.253
Westland|northwest|47.577|-122.334
Bushmills|bushmills|55.203|-6.517
Teeling|dublin|53.337|-6.277
Yamazaki|kansai|34.893|135.674
Hakushu|yamanashi|35.827|138.300
Miyagikyo|miyagi|38.310|140.650
Kavalan|taiwan|24.730|121.690
Amrut|karnataka|12.890|77.450
Penderyn|wales|51.763|-3.520
Crown Royal, Gimli|canadawest|50.640|-97.000
Hiram Walker|ontariow|42.327|-82.998
Brotherhood Winery|hudson|41.428|-74.166
Benmarl Winery|hudson|41.655|-73.985
Millbrook Vineyards|hudson|41.845|-73.625
Whitecliff Vineyard|hudson|41.675|-74.105
Clinton Vineyards|hudson|41.875|-73.790
Wente Vineyards|livermore|37.630|-121.750
Concannon Vineyard|livermore|37.667|-121.740
Steele Wines|lakecounty|38.965|-122.830
Brassfield Estate|lakecounty|39.040|-122.670
Talley Vineyards|slocoast|35.140|-120.520
Tolosa Winery|slocoast|35.215|-120.620
South Coast Winery|temecula|33.525|-117.075
Callaway Vineyard|temecula|33.520|-117.065
Syncline|gorge|45.700|-121.300
Hedges Family Estate|yakima|46.285|-119.450
Kiona Vineyards|yakima|46.280|-119.440
McPherson Cellars|txhigh|33.585|-101.845
Llano Estacado|txhigh|33.500|-101.840
Callaghan Vineyards|arizona|31.665|-110.530
Caduceus Cellars|arizona|34.749|-112.114
Gruet|newmexico|35.170|-106.590
Carlson Vineyards|colorado|39.100|-108.350
Stone Hill Winery|missouri|38.700|-91.445
Augusta Winery|missouri|38.572|-90.882
St. Julian|michshore|42.215|-85.890
Presque Isle Wine Cellars|lakeerie|42.225|-79.830
Renault Winery|njcoast|39.545|-74.600
Black Ankle Vineyards|maryland|39.420|-77.130
Newport Vineyards|newengland|41.545|-71.270
Shelton Vineyards|yadkin|36.375|-80.755
Childress Vineyards|yadkin|35.805|-80.260
Wolf Mountain Vineyards|dahlonega|34.570|-83.970
Tuthilltown Spirits|newyorkw|41.690|-74.175
Kings County Distillery|newyorkw|40.700|-73.980
Balcones|texasw|31.550|-97.130
Garrison Brothers|texasw|30.245|-98.560`.trim().split('\n').map(l => { const [name, region, lat, lon] = l.split('|'); return { name, region, lat: +lat, lon: +lon }; });

/* Town names, for finding your way on the map */
const TOWNS = `Paris 48.857 2.352|Bordeaux 44.838 -0.579|Lyon 45.764 4.836|Dijon 47.322 5.041|Reims 49.258 4.032|Marseille 43.296 5.370|Tours 47.394 0.685|Strasbourg 48.573 7.752|Milan 45.464 9.190|Turin 45.070 7.687|Florence 43.770 11.256|Siena 43.319 11.331|Verona 45.438 10.992|Venice 45.440 12.316|Rome 41.903 12.496|Catania 37.503 15.087|Madrid 40.417 -3.704|Barcelona 41.385 2.173|Bilbao 43.263 -2.935|Seville 37.389 -5.984|Lisbon 38.722 -9.139|Porto 41.158 -8.629|Frankfurt 50.110 8.682|Vienna 48.208 16.374|Budapest 47.498 19.040|Athens 37.984 23.728|London 51.507 -0.128|Edinburgh 55.953 -3.188|Inverness 57.478 -4.225|Glasgow 55.864 -4.252|Dublin 53.350 -6.260|Tbilisi 41.715 44.827|San Francisco 37.775 -122.419|Los Angeles 34.052 -118.244|Sacramento 38.582 -121.494|Portland 45.515 -122.678|Seattle 47.606 -122.332|New York 40.713 -74.006|Louisville 38.253 -85.758|Mendoza -32.890 -68.844|Santiago -33.449 -70.669|Buenos Aires -34.604 -58.382|Cape Town -33.925 18.424|Adelaide -34.929 138.601|Melbourne -37.814 144.963|Perth -31.951 115.861|Sydney -33.869 151.209|Blenheim -41.514 173.961|Wellington -41.287 174.776|Auckland -36.848 174.763|Queenstown -45.031 168.663|Tokyo 35.677 139.650|Sapporo 43.062 141.354|Nashville 36.163 -86.781|Austin 30.267 -97.743|Toronto 43.653 -79.383|Vancouver 49.283 -123.121|Calgary 51.045 -114.057|Taipei 25.033 121.565|Bengaluru 12.972 77.595|Cardiff 51.482 -3.179|Osaka 34.694 135.502|Beirut 33.894 35.502|Naples 40.852 14.268|Bari 41.117 16.872|Palermo 38.116 13.361|Cagliari 39.224 9.121|Ajaccio 41.919 8.739|Montpellier 43.611 3.877|Granada 37.177 -3.599|Bucharest 44.427 26.103|Split 43.508 16.440|Montevideo -34.901 -56.165|Hobart -42.882 147.327|Beijing 39.904 116.407|Albany 42.653 -73.757|Boston 42.360 -71.058|Philadelphia 39.952 -75.165|Baltimore 39.290 -76.612|Charlotte 35.227 -80.843|Atlanta 33.749 -84.388|St. Louis 38.627 -90.199|Denver 39.739 -104.990|Albuquerque 35.084 -106.650|Phoenix 33.448 -112.074|Lubbock 33.578 -101.855|San Diego 32.716 -117.161|Chicago 41.878 -87.630|Buffalo 42.886 -78.878`.split('|').map(t => { const m = /^(.*) (\S+) (\S+)$/.exec(t); return { name: m[1], lat: +m[2], lon: +m[3] }; });

/* Tidbits for the home page: the fact, who says so, their page, and the guide page it belongs to */
const FACTS = [
 {
  "text": "Clay jars from two villages in Georgia held wine around 6000 BCE, the oldest evidence of winemaking found so far.",
  "by": "Wine Spectator",
  "url": "https://www.winespectator.com/webfeature/show/id/Origins-of-Winemaking-Stretch-Back",
  "see": "kakheti"
 },
 {
  "text": "The oldest known winery is about 6,100 years old. It sits in the same Armenian cave where the oldest leather shoe turned up.",
  "by": "National Geographic",
  "url": "https://www.nationalgeographic.com/culture/article/110111-oldest-wine-press-making-winery-armenia-science-ucla",
  "see": ""
 },
 {
  "text": "A sealed bottle of Roman wine has survived for nearly 1,700 years. You can visit it in Speyer, Germany.",
  "by": "Atlas Obscura",
  "url": "https://atlasobscura.com/places/worlds-oldest-bottle-of-wine",
  "see": "pfalz"
 },
 {
  "text": "The oldest vine that still gives fruit grows on a house in Maribor, Slovenia. It is more than 400 years old.",
  "by": "Government of Slovenia",
  "url": "https://www.gov.si/en/news/2020-12-02-worlds-oldest-vine/",
  "see": ""
 },
 {
  "text": "Maribor’s 400-year-old vine has its own anthem.",
  "by": "Atlas Obscura",
  "url": "https://atlasobscura.com/places/the-old-vine",
  "see": ""
 },
 {
  "text": "A Champagne bottle holds 70 to 90 pounds of pressure per square inch, about three times what is in a car tire.",
  "by": "Wine Spectator",
  "url": "https://www.winespectator.com/articles/does-the-size-of-a-champagne-bottle-make-a-difference-in-the-pressure-inside-47211",
  "see": "champagne"
 },
 {
  "text": "One estimate puts the bubbles in a bottle of Champagne at 49 million.",
  "by": "Drift Travel",
  "url": "https://www.pressreader.com/usa/drift-travel-magazine/20210515/282333977845389",
  "see": "champagne"
 },
 {
  "text": "Cabernet Sauvignon is the child of a red grape and a white one: Cabernet Franc and Sauvignon Blanc. DNA proved it in 1997.",
  "by": "Nature Genetics",
  "url": "https://www.nature.com/articles/ng0597-84.pdf",
  "see": "cabernet"
 },
 {
  "text": "Vines are grown from cuttings, so today’s Cabernet is nearly identical to a single plant from the 1600s.",
  "by": "UC Davis",
  "url": "https://www.ucdavis.edu/food/news/cabernet-sauvignons-long-memory-revealed",
  "see": "cabernet"
 },
 {
  "text": "California’s Zinfandel is really Croatian. DNA matched it to a native grape on the Dalmatian coast in 2001.",
  "by": "UC Davis",
  "url": "https://www.ucdavis.edu/news/researchers-discover-zinfandels-hidden-roots",
  "see": "zinfandel"
 },
 {
  "text": "Zinfandel’s original name, Tribidrag, was confirmed from a 90-year-old pressed leaf in a Dalmatian plant collection.",
  "by": "Oxford University Press",
  "url": "https://blog.oup.com/2015/11/wine-dna-profiling/",
  "see": "dalmatia"
 },
 {
  "text": "Carmenère was thought lost until November 24, 1994, when a visiting expert spotted it in Chile, growing under the name Merlot.",
  "by": "Decanter",
  "url": "https://www.decanter.com/wine/carmenere/international-carmenere-day/",
  "see": "carmenere"
 },
 {
  "text": "In 1976 French judges tasted blind and picked two Napa wines over the best of Bordeaux and Burgundy.",
  "by": "Smithsonian",
  "url": "https://www.smithsonianmag.com/smithsonian-institution/that-revolutionary-may-day-1976-when-california-wines-bested-france-finest-180958971/",
  "see": "napa"
 },
 {
  "text": "The Napa Chardonnay that won in Paris in 1976 cost about $6.50. A bottle is now in the Smithsonian.",
  "by": "CNN",
  "url": "https://krdo.com/?p=535383",
  "see": "chardonnay"
 },
 {
  "text": "The insect that wrecked Europe’s vineyards in the 1800s is under a millimeter long.",
  "by": "The Irish Times",
  "url": "https://www.irishtimes.com/life-and-style/food-and-drink/phylloxera-the-parasite-that-changed-wine-forever-1.2042852",
  "see": ""
 },
 {
  "text": "One proposed cure for phylloxera was to bury a live toad under each vine. Grafting onto American roots worked better.",
  "by": "Food & Wine",
  "url": "https://www.aol.com/lifestyle/phylloxera-explained-vine-killing-pest-160000317.html",
  "see": ""
 },
 {
  "text": "France’s wine output fell by almost three quarters between 1875 and 1889, mostly because of one insect.",
  "by": "Wikipedia",
  "url": "https://en.wikipedia.org/wiki/Phylloxera",
  "see": ""
 },
 {
  "text": "A few tiny plots of Bollinger’s Pinot Noir never caught phylloxera, and nobody knows why.",
  "by": "Decanter",
  "url": "https://www.decanter.com/features/phylloxera-the-great-escape-247887/",
  "see": "champagne"
 },
 {
  "text": "Phylloxera can’t live in very sandy soil, so some sandy vineyards still grow on their own roots.",
  "by": "The Irish Times",
  "url": "https://www.irishtimes.com/life-and-style/food-and-drink/phylloxera-the-parasite-that-changed-wine-forever-1.2042852",
  "see": "toro"
 },
 {
  "text": "Spain has the most vineyard land of any country, but Italy makes the most wine.",
  "by": "OIV",
  "url": "https://www.oiv.int/sites/default/files/2026-05/OIV-State_of_the_World_Wine_Sector_in_2025_1.pdf",
  "see": ""
 },
 {
  "text": "The world’s vineyards shrank in 2025 for the sixth year in a row.",
  "by": "OIV",
  "url": "https://www.beveragedaily.com/Article/2026/05/19/global-wine-production-and-vineyard-area/",
  "see": ""
 },
 {
  "text": "The steepest vineyard in the world, the Bremmer Calmont, is on the Mosel.",
  "by": "Lech Zürs",
  "url": "https://www.lechzuers.com/en/magazin/11-facts-about-wine",
  "see": "mosel"
 },
 {
  "text": "Scotland ships 43 bottles of Scotch every second.",
  "by": "Scotch Whisky Association",
  "url": "https://scotch-whisky.org.uk/newsroom/2025-export-figures/",
  "see": "blendedscotch"
 },
 {
  "text": "About 22 million casks are aging in Scotland, enough for some 12 billion bottles.",
  "by": "Scotch Whisky Association",
  "url": "https://scotch-whisky.org.uk/insights/facts-figures",
  "see": "malt"
 },
 {
  "text": "Around 2 percent of the whisky in a cask evaporates each year. Distillers call it the angels’ share.",
  "by": "The Scotch Whisky Experience",
  "url": "https://www.scotchwhiskyexperience.co.uk/top-10-fun-scotch-whisky-facts/",
  "see": "malt"
 },
 {
  "text": "India buys more bottles of Scotch than any other country.",
  "by": "Scotch Whisky Association",
  "url": "https://scotch-whisky.org.uk/newsroom/2025-export-figures/",
  "see": "blendedscotch"
 },
 {
  "text": "Campbeltown once had more than 30 distilleries. Three are left.",
  "by": "VisitScotland",
  "url": "https://ebooks.visitscotland.com/whisky-distilleries-guides/",
  "see": "campbeltown"
 },
 {
  "text": "The line between Highland and Lowland whisky was first drawn by a tax law in 1784.",
  "by": "VinePair",
  "url": "https://vinepair.com/articles/scotlands-regional-scotch-styles-map/",
  "see": "highlands"
 },
 {
  "text": "Canadian whisky can be called rye even when there is no rye in it.",
  "by": "Whisky Advocate",
  "url": "https://whiskyadvocate.com/glossary/canadian-whisky/",
  "see": "canadian"
 },
 {
  "text": "Until 2021 there was no agreed definition of Japanese whisky, and some bottles held whisky from other countries.",
  "by": "Imbibe",
  "url": "https://imbibemagazine.com/ushering-in-a-new-era-of-transparency-for-japanese-whisky/",
  "see": "japanese"
 },
 {
  "text": "American single malt became an official type of whiskey on January 19, 2025.",
  "by": "Federal Register",
  "url": "https://www.govinfo.gov/content/pkg/FR-2024-12-18/pdf/2024-29938.pdf",
  "see": "americanmalt"
 },
 {
  "text": "Taiwan sold its first whisky in 2006 and now makes award winners.",
  "by": "Food & Wine",
  "url": "https://www.yahoo.com/lifestyle/articles/best-single-malt-whiskies-around-170000306.html",
  "see": "taiwanese"
 }
];
