import type { MockTest } from '../types/quiz';

export const SAMPLE_TESTS: MockTest[] = [
  {
    id: 'sample-rssb-cet-2024-s1',
    title: 'RSSB CET (Graduation Level) 2024 — Shift 1 PYQ',
    board: 'RSSB',
    examYear: '2024',
    timeMinutes: 15,
    createdAt: 1732500000000,
    source: 'sample',
    questions: [
      {
        questionNumber: 1,
        subject: 'Rajasthan History',
        text: 'कालीबंगा पुरातात्विक स्थल, जहाँ से जुते हुए खेत के साक्ष्य मिले हैं, राजस्थान के किस जिले में स्थित है?\n(Kalibanga archaeological site, where evidence of ploughed fields was found, is located in which district of Rajasthan?)',
        options: [
          'श्रीगंगानगर (Sri Ganganagar)',
          'हनुमानगढ़ (Hanumangarh)',
          'बीकानेर (Bikaner)',
          'चूरू (Churu)',
        ],
        correctIndex: 1,
        isDeleted: false,
        explanation:
          'कालीबंगा घग्घर नदी के बाएँ तट पर हनुमानगढ़ जिले में स्थित है। इसकी खोज अमलानंद घोष (1952) ने की थी।',
      },
      {
        questionNumber: 2,
        subject: 'Art & Culture',
        text: 'निम्नलिखित राजस्थान के प्रमुख दुर्गों को उनके जिलों से सुमेलित कीजिए और सही कूट का चयन कीजिए:\n(Match the following major forts of Rajasthan with their districts and select the correct code:)',
        matchTable: {
          leftHeader: 'सूची-I (दुर्ग / Fort)',
          rightHeader: 'सूची-II (जिला / District)',
          rows: [
            { left: 'a. मेहरानगढ़ (Mehrangarh)', right: '1. जैसलमेर (Jaisalmer)' },
            { left: 'b. सोनारगढ़ (Sonargarh)', right: '2. जोधपुर (Jodhpur)' },
            { left: 'c. गागरोन दुर्ग (Gagron Fort)', right: '3. झालावाड़ (Jhalawar)' },
            { left: 'd. रणथंभौर दुर्ग (Ranthambore)', right: '4. सवाई माधोपुर (Sawai Madhopur)' },
          ],
        },
        options: [
          'a-2, b-1, c-3, d-4',
          'a-1, b-2, c-3, d-4',
          'a-2, b-3, c-1, d-4',
          'a-4, b-1, c-3, d-2',
        ],
        correctIndex: 0,
        isDeleted: false,
        explanation:
          'मेहरानगढ़ जोधपुर में, सोनारगढ़ जैसलमेर में, गागरोन जलदुर्ग झालावाड़ में तथा रणथंभौर सवाई माधोपुर में स्थित है।',
      },
      {
        questionNumber: 3,
        subject: 'Rajasthan Geography',
        text: 'राजस्थान में अरावली पर्वतमाला की सबसे ऊँची चोटी "गुरु शिखर" की ऊँचाई कितनी है?\n(What is the height of "Guru Shikhar", the highest peak of the Aravalli range in Rajasthan?)',
        options: [
          '1597 मीटर (1597 m)',
          '1722 मीटर (1722 m)',
          '1442 मीटर (1442 m)',
          '1380 मीटर (1380 m)',
        ],
        correctIndex: 1,
        isDeleted: false,
        explanation:
          'गुरु शिखर (माउंट आबू, सिरोही) की ऊँचाई 1722 मीटर है। कर्नल जेम्स टॉड ने इसे "संतों का शिखर" कहा था।',
      },
      {
        questionNumber: 4,
        subject: 'Rajasthan Polity',
        text: 'राजस्थान राज्य मानवाधिकार आयोग (RSHRC) के अध्यक्ष एवं सदस्यों की नियुक्ति किसके द्वारा की जाती है?\n(Who appoints the Chairperson and members of the Rajasthan State Human Rights Commission?)',
        options: [
          'भारत के राष्ट्रपति (President of India)',
          'राजस्थान उच्च न्यायालय के मुख्य न्यायाधीश (Chief Justice of Rajasthan HC)',
          'राजस्थान के राज्यपाल (Governor of Rajasthan)',
          'राज्य के मुख्यमंत्री (Chief Minister of Rajasthan)',
        ],
        correctIndex: 2,
        isDeleted: false,
        explanation:
          'राज्यपाल द्वारा मुख्यमंत्री की अध्यक्षता वाली चयन समिति की सिफारिश पर अध्यक्ष एवं सदस्यों की नियुक्ति की जाती है।',
      },
      {
        questionNumber: 5,
        subject: 'Rajasthan Economy',
        text: 'राजस्थान की किस झील से देश के कुल नमक उत्पादन का लगभग 8.7% प्राप्त होता है?\n(Which lake in Rajasthan accounts for approximately 8.7% of India’s total salt production?)',
        options: [
          'डीडवाना झील (Didwana Lake)',
          'पचपदरा झील (Pachpadra Lake)',
          'सांभर झील (Sambhar Lake)',
          'लूणकरणसर झील (Lunkaransar Lake)',
        ],
        correctIndex: 2,
        isDeleted: false,
        explanation:
          'सांभर झील भारत की सबसे बड़ी अंतःस्थलीय खारे पानी की झील है, जहाँ हिंदुस्तान सांभर साल्ट्स लिमिटेड द्वारा नमक उत्पादन किया जाता है।',
      },
      {
        questionNumber: 6,
        subject: 'Rajasthan Current / Official Key (*)',
        text: 'राजस्थान बजट घोषणा के अनुसार नवीनतम जिला पुनर्गठन में कुल संभागों की संख्या के संदर्भ में विवादित प्रश्न (Official Key Marked Deleted *):\n(Question marked as Deleted (*) in Official RSSB Final Answer Key)',
        options: [
          '7 संभाग (7 Divisions)',
          '8 संभाग (8 Divisions)',
          '10 संभाग (10 Divisions)',
          '12 संभाग (12 Divisions)',
        ],
        correctIndex: -1,
        isDeleted: true,
        explanation:
          'आधिकारिक अंतिम उत्तर कुंजी में इस प्रश्न को विलोपित (*) घोषित किया गया है। RPSC/RSSB नियम के अनुसार इस पर कोई ऋणात्मक अंकन नहीं होता और बोनस अंक प्रदान किए जाते हैं।',
      },
    ],
  },
  {
    id: 'sample-rpsc-ras-pre-2023',
    title: 'RPSC RAS Prelims 2023 — Rajasthan GK Mini Mock',
    board: 'RPSC',
    examYear: '2023',
    timeMinutes: 12,
    createdAt: 1732400000000,
    source: 'sample',
    questions: [
      {
        questionNumber: 1,
        subject: 'Rajasthan History',
        text: '1857 के स्वतंत्रता संग्राम के समय कोटा में क्रांति का नेतृत्व किन दो प्रमुख नेताओं ने किया था?\n(Which two prominent leaders led the 1857 revolt in Kota?)',
        options: [
          'कुशाल सिंह एवं हीरालाल',
          'जयदयाल एवं मेहराब खाँ',
          'अर्जुन लाल सेठी एवं केसरी सिंह',
          'रामचंद्र एवं हीरालाल शास्त्री',
        ],
        correctIndex: 1,
        isDeleted: false,
        explanation:
          '15 अक्टूबर 1857 को लाला जयदयाल और रिसालदार मेहराब खाँ के नेतृत्व में कोटा में जन-विद्रोह हुआ था।',
      },
      {
        questionNumber: 2,
        subject: 'Art & Culture',
        text: 'निम्नलिखित लोक देवताओं को उनके प्रमुख तीर्थ स्थलों से सुमेलित कीजिए:\n(Match the following folk deities of Rajasthan with their principal shrines:)',
        matchTable: {
          leftHeader: 'सूची-I (लोक देवता / Folk Deity)',
          rightHeader: 'सूची-II (मुख्य स्थल / Shrine)',
          rows: [
            { left: 'a. रामदेवजी (Ramdevji)', right: '1. रुणेचा (पोकरण)' },
            { left: 'b. पाबूजी (Pabuji)', right: '2. कोलू मण्ड (फलोदी)' },
            { left: 'c. गोगाजी (Gogaji)', right: '3. ददरेवा / गोगामेड़ी' },
            { left: 'd. तेजाजी (Tejaji)', right: '4. खरनाल (नागौर)' },
          ],
        },
        options: [
          'a-1, b-2, c-3, d-4',
          'a-2, b-1, c-4, d-3',
          'a-1, b-3, c-2, d-4',
          'a-4, b-2, c-3, d-1',
        ],
        correctIndex: 0,
        isDeleted: false,
        explanation:
          'रामदेवजी (रुणेचा), पाबूजी (कोलू मण्ड), गोगाजी (ददरेवा व गोगामेड़ी), तथा तेजाजी (खरनाल) सभी सुमेलित हैं।',
      },
      {
        questionNumber: 3,
        subject: 'Rajasthan Geography',
        text: 'बनास नदी का उद्गम स्थल राजस्थान के किस जिले की पहाड़ियों से होता है?\n(From which district’s hills does the Banas river originate?)',
        options: [
          'उदयपुर (गोगुंदा की पहाड़ियाँ)',
          'राजसमंद (खमनोर की पहाड़ियाँ)',
          'अजमेर (नाग पहाड़)',
          'जयपुर (बैराठ की पहाड़ियाँ)',
        ],
        correctIndex: 1,
        isDeleted: false,
        explanation:
          'बनास नदी (वन की आशा) का उद्गम राजसमंद जिले में कुंभलगढ़ के निकट खमनोर की पहाड़ियों से होता है।',
      },
      {
        questionNumber: 4,
        subject: 'Art & Culture',
        text: 'प्रसिद्ध "बणी-ठणी" चित्रकला राजस्थान की किस चित्रशैली से संबंधित है?\n(The famous "Bani-Thani" painting belongs to which school of Rajasthani painting?)',
        options: [
          'मेवाड़ शैली (Mewar School)',
          'मारवाड़ शैली (Marwar School)',
          'किशनगढ़ शैली (Kishangarh School)',
          'बूँदी शैली (Bundi School)',
        ],
        correctIndex: 2,
        isDeleted: false,
        explanation:
          'बणी-ठणी को चित्रकार निहालचंद ने राजा सावंत सिंह (नागरीदास) के शासनकाल में किशनगढ़ शैली में चित्रित किया था।',
      },
      {
        questionNumber: 5,
        subject: 'Rajasthan Polity',
        text: 'पंचायती राज व्यवस्था का शुभारंभ 2 अक्टूबर 1959 को राजस्थान के किस जिले से हुआ था?\n(In which district of Rajasthan was the Panchayati Raj system inaugurated on 2 October 1959?)',
        options: [
          'नागौर (बगदरी गाँव)',
          'अजमेर (पुष्कर)',
          'जोधपुर (बिलाड़ा)',
          'सीकर (नीमकाथाना)',
        ],
        correctIndex: 0,
        isDeleted: false,
        explanation:
          'तत्कालीन प्रधानमंत्री पं. जवाहरलाल नेहरू ने 2 अक्टूबर 1959 को नागौर जिले के बगदरी गाँव से त्रि-स्तरीय पंचायती राज व्यवस्था का उद्घाटन किया था।',
      },
    ],
  },
];
