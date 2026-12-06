// City|Region|Category|Latitude|Longitude|Daily INR|Months|Attractions|Food|Festival|Photo
const india = `
Udaipur|Rajasthan|Heritage|24.5854|73.7125|3500|Oct–Mar|City Palace;Lake Pichola;Bagore Ki Haveli|Dal baati churma|Mewar Festival|udaipur
Alleppey|Kerala|Nature|9.4981|76.3388|2900|Nov–Feb|Vembanad Lake;Alappuzha Beach;Kuttanad|Karimeen pollichathu|Nehru Trophy Boat Race|alleppey
Manali|Himachal Pradesh|Mountains|32.2432|77.1892|3200|Mar–Jun|Hadimba Temple;Solang Valley;Old Manali|Siddu|Kullu Dussehra
Bengaluru|Karnataka|City|12.9716|77.5946|3600|Oct–Feb|Cubbon Park;Lalbagh;Bangalore Palace|Masala dosa|Bengaluru Karaga
Mysuru|Karnataka|Heritage|12.2958|76.6394|2600|Oct–Mar|Mysore Palace;Chamundi Hill;Devaraja Market|Mysore pak|Mysuru Dasara
Coorg|Karnataka|Nature|12.4244|75.7382|3200|Oct–Mar|Abbey Falls;Raja’s Seat;Dubare|Pandi curry|Puttari
Hampi|Karnataka|Heritage|15.335|76.46|2300|Oct–Feb|Virupaksha Temple;Vittala Temple;Matanga Hill|Jolada rotti|Hampi Utsav
Gokarna|Karnataka|Beach|14.55|74.32|2700|Nov–Feb|Om Beach;Kudle Beach;Mahabaleshwar Temple|Coastal fish curry|Mahashivaratri
Chikmagalur|Karnataka|Mountains|13.3161|75.772|3200|Sep–Mar|Mullayanagiri;Baba Budangiri;Coffee Museum|Filter coffee|Suggi Habba
Munnar|Kerala|Mountains|10.0889|77.0595|3100|Sep–Mar|Tea Museum;Eravikulam National Park;Mattupetty Dam|Appam and stew|Onam
Kochi|Kerala|Heritage|9.9312|76.2673|3400|Nov–Feb|Fort Kochi;Mattancherry Palace;Jew Town|Kerala seafood|Cochin Carnival
Wayanad|Kerala|Nature|11.6854|76.132|3200|Oct–Mar|Edakkal Caves;Pookode Lake;Banasura Sagar Dam|Malabar biryani|Onam
Shimla|Himachal Pradesh|Mountains|31.1048|77.1734|3200|Mar–Jun|The Ridge;Jakhu Temple;Kalka–Shimla Railway|Chana madra|Shimla Summer Festival
Dharamshala|Himachal Pradesh|Mountains|32.219|76.3234|2700|Mar–Jun|Namgyal Monastery;Bhagsu Falls;Dharamkot|Tibetan momos|Losar
Kasol|Himachal Pradesh|Adventure|32.01|77.315|2400|Apr–Jun|Parvati Valley;Chalal;Manikaran|Trout and thukpa|Kullu Dussehra
Jaipur|Rajasthan|Heritage|26.9124|75.7873|3100|Oct–Mar|Amer Fort;Hawa Mahal;Jantar Mantar|Pyaaz kachori|Teej
Jaisalmer|Rajasthan|Adventure|26.9157|70.9083|3400|Nov–Feb|Jaisalmer Fort;Patwon Ki Haveli;Sam Sand Dunes|Ker sangri|Desert Festival
Jodhpur|Rajasthan|Heritage|26.2389|73.0243|3000|Oct–Mar|Mehrangarh Fort;Jaswant Thada;Toorji Ka Jhalra|Mirchi bada|Marwar Festival
Baga|Goa|Beach|15.5553|73.7517|4100|Nov–Feb|Baga Beach;Baga River;Tito’s Lane|Goan prawn curry|Goa Carnival
Calangute|Goa|Beach|15.544|73.7553|3600|Nov–Feb|Calangute Beach;St. Alex Church;Candolim|Goan vindaloo|São João
Palolem|Goa|Beach|15.01|74.023|3300|Nov–Feb|Palolem Beach;Patnem Beach;Canacona|Fish thali|Goa Carnival
Rishikesh|Uttarakhand|Adventure|30.0869|78.2676|2700|Oct–Apr|Triveni Ghat;Ram Jhula;Beatles Ashram|Aloo ke gutke|International Yoga Festival
Mussoorie|Uttarakhand|Mountains|30.4598|78.0644|3000|Mar–Jun|Landour;Camel’s Back Road;Company Garden|Garhwali thali|Uttarayani
Nainital|Uttarakhand|Mountains|29.3919|79.4542|3300|Mar–Jun|Naini Lake;Snow View;Naina Devi Temple|Bal mithai|Nanda Devi Festival
Ooty|Tamil Nadu|Mountains|11.4064|76.6932|3000|Mar–Jun|Botanical Garden;Nilgiri Mountain Railway;Ooty Lake|Varkey biscuits|Ooty Flower Show
Kodaikanal|Tamil Nadu|Mountains|10.2381|77.4892|3000|Oct–Mar|Kodaikanal Lake;Coaker’s Walk;Pillar Rocks|Homemade chocolate|Pongal
Chennai|Tamil Nadu|City|13.0827|80.2707|3200|Nov–Feb|Marina Beach;Kapaleeshwarar Temple;Fort St. George|Idli and filter coffee|Chennai Music Season
Madurai|Tamil Nadu|Pilgrimage|9.9252|78.1198|2500|Nov–Feb|Meenakshi Temple;Thirumalai Nayakkar Mahal;Gandhi Museum|Jigarthanda|Chithirai Festival
Mumbai|Maharashtra|City|19.076|72.8777|4600|Nov–Feb|Gateway of India;Marine Drive;Elephanta Caves|Vada pav|Ganesh Chaturthi
Pune|Maharashtra|City|18.5204|73.8567|3200|Oct–Feb|Shaniwar Wada;Aga Khan Palace;Sinhagad|Misal pav|Pune Ganeshotsav
Lonavala|Maharashtra|Mountains|18.7557|73.4091|3400|Jun–Sep|Karla Caves;Bhushi Dam;Lohagad|Chikki|Ganesh Chaturthi
Mahabaleshwar|Maharashtra|Mountains|17.9307|73.6477|3700|Nov–Mar|Venna Lake;Arthur’s Seat;Mapro Garden|Strawberries and cream|Strawberry Festival
Srinagar|Jammu and Kashmir|Nature|34.0837|74.7973|4000|Apr–Oct|Dal Lake;Shalimar Bagh;Hazratbal|Kashmiri wazwan|Tulip Festival
Gulmarg|Jammu and Kashmir|Adventure|34.0484|74.3805|5200|Dec–Mar|Gulmarg Gondola;Apharwat Peak;Strawberry Valley|Kahwa|Snow Festival
Pahalgam|Jammu and Kashmir|Mountains|34.016|75.316|3800|Apr–Oct|Betaab Valley;Aru Valley;Lidder River|Dum aloo|Baisakhi
Gangtok|Sikkim|Mountains|27.3314|88.6138|3400|Mar–May, Oct–Nov|Rumtek Monastery;Tashi View Point;MG Marg|Thukpa|Losar
Pelling|Sikkim|Mountains|27.319|88.2367|3000|Mar–May, Oct–Nov|Pemayangtse Monastery;Rabdentse Ruins;Chenrezig Skywalk|Gundruk soup|Pang Lhabsol
Lachung|Sikkim|Mountains|27.685|88.743|4200|Apr–Jun|Yumthang Valley;Lachung Monastery;Shingba Sanctuary|Momos|Losar
Visakhapatnam|Andhra Pradesh|Beach|17.6868|83.2185|2800|Nov–Feb|Ramakrishna Beach;Kailasagiri;INS Kursura Museum|Andhra seafood|Visakha Utsav
Tawang|Arunachal Pradesh|Mountains|27.586|91.859|3700|Apr–Jun|Tawang Monastery;Jaswant Garh;Sela Pass|Zan|Losar
Kaziranga|Assam|Wildlife|26.58|93.17|4000|Nov–Apr|Kaziranga National Park;Orchid Park;Kohora Range|Masor tenga|Bohag Bihu
Bodh Gaya|Bihar|Pilgrimage|24.6961|84.987|2200|Oct–Mar|Mahabodhi Temple;Great Buddha Statue;Royal Bhutan Monastery|Litti chokha|Buddha Purnima
Jagdalpur|Chhattisgarh|Nature|19.07|82.03|2300|Oct–Feb|Chitrakote Falls;Tirathgarh Falls;Kanger Valley|Chila|Bastar Dussehra
Kutch|Gujarat|Nature|23.7337|69.8597|3800|Nov–Feb|White Rann;Kala Dungar;Hodka|Kutchi dabeli|Rann Utsav
Kurukshetra|Haryana|Pilgrimage|29.9695|76.8783|2300|Oct–Mar|Brahma Sarovar;Jyotisar;Sheikh Chilli’s Tomb|Bajra roti|Gita Mahotsav
Deoghar|Jharkhand|Pilgrimage|24.476|86.694|2100|Oct–Mar|Baidyanath Temple;Trikut Hills;Naulakha Temple|Dhuska|Shravani Mela
Khajuraho|Madhya Pradesh|Heritage|24.8318|79.9199|2500|Oct–Mar|Western Group of Temples;Raneh Falls;ASI Museum|Dal bafla|Khajuraho Dance Festival
Imphal|Manipur|Heritage|24.817|93.9368|2800|Oct–Mar|Kangla Fort;Ima Keithel;Loktak Lake|Eromba|Sangai Festival
Shillong|Meghalaya|Nature|25.5788|91.8933|3300|Mar–May, Oct–Nov|Ward’s Lake;Elephant Falls;Don Bosco Museum|Jadoh|Shillong Cherry Blossom Festival
Aizawl|Mizoram|Mountains|23.7271|92.7176|2900|Oct–Mar|Durtlang Hills;Solomon’s Temple;Mizoram State Museum|Bai|Chapchar Kut
Kohima|Nagaland|Heritage|25.6751|94.1086|3100|Oct–Mar|Kohima War Cemetery;Kisama Heritage Village;Dzüko Valley|Smoked pork with bamboo shoot|Hornbill Festival
Puri|Odisha|Pilgrimage|19.8135|85.8312|2700|Oct–Feb|Jagannath Temple;Puri Beach;Raghurajpur|Khaja|Rath Yatra
Amritsar|Punjab|Heritage|31.634|74.8723|3000|Oct–Mar|Golden Temple;Jallianwala Bagh;Partition Museum|Amritsari kulcha|Vaisakhi
Hyderabad|Telangana|Heritage|17.385|78.4867|3300|Oct–Feb|Charminar;Golconda Fort;Salar Jung Museum|Hyderabadi biryani|Bonalu
Agartala|Tripura|Heritage|23.8315|91.2868|2550|Oct–Mar|Ujjayanta Palace;Tripura State Museum;Neermahal|Mui borok|Kharchi Puja
Varanasi|Uttar Pradesh|Pilgrimage|25.3176|82.9739|2900|Oct–Mar|Dashashwamedh Ghat;Sarnath;Kashi Vishwanath|Kachori sabzi|Dev Deepawali
Kolkata|West Bengal|City|22.5726|88.3639|2900|Nov–Feb|Victoria Memorial;Indian Museum;Park Street|Kathi roll|Durga Puja
Port Blair|Andaman and Nicobar Islands|Beach|11.6234|92.7265|4500|Nov–Apr|Cellular Jail;Corbyn’s Cove;Netaji Subhas Chandra Bose Island|Island seafood|Island Tourism Festival
Chandigarh|Chandigarh|City|30.7333|76.7794|3000|Oct–Mar|Rock Garden;Sukhna Lake;Capitol Complex|Chole bhature|Rose Festival
Diu|Dadra and Nagar Haveli and Daman and Diu|Beach|20.7144|70.9874|3100|Nov–Feb|Diu Fort;Nagoa Beach;Naida Caves|Seafood thali|Festa de Diu
New Delhi|Delhi|City|28.6139|77.209|4000|Oct–Mar|Humayun’s Tomb;Red Fort;Lodhi Garden|Chaat|Diwali
Leh|Ladakh|Adventure|34.1526|77.5771|4800|Jun–Sep|Leh Palace;Shanti Stupa;Thiksey Monastery|Skyu|Hemis Festival
Agatti|Lakshadweep|Beach|10.85|72.193|5500|Oct–Mar|Agatti Lagoon;Agatti Beach;Coral reefs|Tuna curry|Eid
Puducherry|Puducherry|Beach|11.9416|79.8083|3400|Nov–Feb|White Town;Promenade Beach;Botanical Garden|French-Tamil seafood|Bastille Day
`;
const world = `
Kyoto|Japan|Heritage|35.0116|135.7681|10500|Mar–May, Oct–Nov|Fushimi Inari;Kiyomizu-dera;Arashiyama|Yudofu|Gion Matsuri|kyoto
Bali|Indonesia|Nature|-8.4095|115.1889|5400|Apr–Oct|Tegallalang Rice Terraces;Ubud Monkey Forest;Tirta Empul|Nasi campur|Galungan|bali
Dolomites|Italy|Mountains|46.694|12.085|12500|Jun–Sep|Lago di Braies;Tre Cime di Lavaredo;Cortina d’Ampezzo|Canederli|Festa delle Dolomiti|dolomites
Paris|France|City|48.8566|2.3522|12500|Apr–Jun, Sep–Oct|Eiffel Tower;Louvre;Montmartre|Croissants|Bastille Day
Lucerne|Switzerland|Mountains|47.0502|8.3093|15500|May–Sep|Chapel Bridge;Mount Pilatus;Lake Lucerne|Rösti|Lucerne Festival
Bangkok|Thailand|City|13.7563|100.5018|5400|Nov–Feb|Grand Palace;Wat Arun;Chatuchak|Pad Thai|Songkran
Singapore|Singapore|City|1.3521|103.8198|11000|Feb–Apr|Gardens by the Bay;National Gallery;Singapore Botanic Gardens|Chicken rice|Mid-Autumn Festival
Dubai|United Arab Emirates|City|25.2048|55.2708|12000|Nov–Mar|Burj Khalifa;Al Fahidi;Dubai Creek|Machboos|Dubai Shopping Festival
Maafushi|Maldives|Beach|3.9426|73.4908|8500|Dec–Apr|Bikini Beach;Maafushi Lagoon;South Malé Atoll|Mas huni|Eid
New York|United States|City|40.7128|-74.006|15500|Apr–Jun, Sep–Nov|Central Park;Metropolitan Museum of Art;Brooklyn Bridge|New York pizza|Tribeca Festival
London|United Kingdom|City|51.5072|-0.1276|14500|May–Sep|British Museum;Tower of London;South Bank|Fish and chips|Notting Hill Carnival
Sydney|Australia|City|-33.8688|151.2093|14000|Sep–Nov, Mar–May|Opera House;Bondi Beach;Royal Botanic Garden|Barramundi|Vivid Sydney
Queenstown|New Zealand|Adventure|-45.0312|168.6626|13500|Dec–Mar|Lake Wakatipu;Bob’s Peak;Queenstown Gardens|New Zealand lamb|Queenstown Winter Festival
Seoul|South Korea|City|37.5665|126.978|9000|Apr–May, Sep–Oct|Gyeongbokgung;Bukchon Hanok Village;Namsan|Bibimbap|Lotus Lantern Festival
Hội An|Vietnam|Heritage|15.8801|108.338|5300|Feb–Apr|Ancient Town;Japanese Covered Bridge;An Bang Beach|Cao lầu|Lantern Festival
George Town|Malaysia|Heritage|5.4141|100.3288|5700|Dec–Feb|Penang Hill;Cheong Fatt Tze Mansion;Clan Jetties|Char kway teow|George Town Festival
Kathmandu|Nepal|Heritage|27.7172|85.324|4000|Mar–May, Oct–Nov|Boudhanath;Durbar Square;Swayambhunath|Dal bhat|Indra Jatra
Galle|Sri Lanka|Beach|6.0535|80.221|5600|Dec–Apr|Galle Fort;Dutch Reformed Church;Unawatuna|Rice and curry|Galle Literary Festival
`;

const descriptions = {
  Udaipur: ['Lakeside palaces, quiet ghats, and the warm colors of Rajasthan.', 'झील किनारे महल, शांत घाट और राजस्थान के सुंदर रंग।', 'ಸರೋವರದ ಅರಮನೆಗಳು, ಶಾಂತ ಘಾಟ್‌ಗಳು ಮತ್ತು ರಾಜಸ್ಥಾನದ ಸುಂದರ ಬಣ್ಣಗಳು.'],
  Alleppey: ['Drift through palm-lined backwaters in a traditional Kerala houseboat.', 'केरल की पारंपरिक हाउसबोट में ताड़ के पेड़ों वाले बैकवॉटर देखें।', 'ಕೇರಳದ ಸಾಂಪ್ರದಾಯಿಕ ಹೌಸ್‌ಬೋಟ್‌ನಲ್ಲಿ ತೆಂಗಿನ ಮರಗಳ ಹಿನ್ನೀರನ್ನು ಅನ್ವೇಷಿಸಿ.'],
  Kyoto: ['Ancient temples, tucked-away alleys, and gardens made for slowing down.', 'प्राचीन मंदिरों, शांत गलियों और सुंदर बगीचों की सैर करें।', 'ಪ್ರಾಚೀನ ದೇವಾಲಯಗಳು, ಶಾಂತ ಬೀದಿಗಳು ಮತ್ತು ಸುಂದರ ತೋಟಗಳನ್ನು ನೋಡಿ.'],
  Bali: ['Terraced rice fields, water temples, and mornings in the hills of Ubud.', 'उबुद की पहाड़ियों में सीढ़ीनुमा धान के खेत और जल मंदिर देखें।', 'ಉಬುದ್ ಬೆಟ್ಟಗಳಲ್ಲಿ ಮೆಟ್ಟಿಲು ಭತ್ತದ ಗದ್ದೆಗಳು ಮತ್ತು ಜಲ ದೇವಾಲಯಗಳನ್ನು ನೋಡಿ.'],
  Dolomites: ['Mirror-still alpine lakes and walking trails beneath dramatic limestone peaks.', 'चूना पत्थर की चोटियों के नीचे शांत झीलें और पैदल रास्ते।', 'ಸುಣ್ಣದ ಕಲ್ಲಿನ ಶಿಖರಗಳ ಕೆಳಗೆ ಶಾಂತ ಸರೋವರಗಳು ಮತ್ತು ನಡಿಗೆ ದಾರಿಗಳು.'],
};
export const categories = ['Heritage', 'Nature', 'Mountains', 'Beach', 'City', 'Adventure', 'Wildlife', 'Pilgrimage'];
export const slug = name => name.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const catalog = [india, world].flatMap((source, index) => source.trim().split('\n').map((row, rank) => {
  const [name, region, category, lat, lon, budget, months, sights, food, festival, photo] = row.split('|');
  const attractions = sights.split(';');
  const description = descriptions[name] || [
    `Explore ${attractions[0]} and nearby sights in ${region}. Try ${food} along the way.`,
    `${region} में ${attractions[0]} और आसपास के आकर्षण देखें। स्थानीय व्यंजन ${food} का स्वाद लें।`,
    `${region}ನಲ್ಲಿ ${attractions[0]} ಮತ್ತು ಹತ್ತಿರದ ಆಕರ್ಷಣೆಗಳನ್ನು ನೋಡಿ. ಸ್ಥಳೀಯ ${food} ರುಚಿ ನೋಡಿ.`
  ];
  return {id:slug(name), name, region, country:index ? region : 'India', category, lat:+lat, lon:+lon, budget:+budget, months, attractions, food, festival, photo:photo ? `/images/${photo}.jpg` : null, description:{en:description[0],hi:description[1],kn:description[2]}, duration:category==='Mountains'||index ? 4 : 3, climate:category==='Mountains'?'Cool':category==='Beach'?'Tropical':'Varied', adventure:category==='Adventure'?'High':category==='Mountains'?'Moderate':'Low', family:category!=='Adventure', couple:true, solo:true, popularity:(photo?220:100)-rank};
}));
