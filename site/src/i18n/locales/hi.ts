import type { Locale } from '../types.ts';

/*
 * Hindi (हिन्दी). Every key of en.ts must be present: the compiler checks this.
 * Lines marked `TODO(review-hi)` were written by an AI model and should be read by a
 * native Hindi speaker before launch (tone, spelling of loanwords, or humour).
 *
 * Brand name: "मोची" is also the Hindi word for cobbler, so "मोची की बेकरी" would read as "the
 * cobbler's bakery". Until the owner decides, Hindi strings keep the Latin "Mochi".
 */
export const locale: Locale = {
  code: 'hi',
  label: 'हिन्दी',
  htmlLang: 'hi',
  messages: {
    // ---- shared chrome ----
    'brand.name': 'Mochi की बेकरी', // TODO(review-hi): brand name, see the note at the top of the file
    'a11y.skip': 'सीधे मुख्य सामग्री पर जाएँ',
    'a11y.mainNav': 'मुख्य नेविगेशन',
    'a11y.categories': 'मेन्यू की श्रेणियाँ',
    'lang.label': 'भाषा',
    'nav.home': 'होम',
    'nav.about': 'हमारे बारे में',
    'nav.menu': 'मेन्यू',
    'nav.order': 'ब्रेड ऑर्डर करें',
    'nav.delivery': 'डिलीवरी',
    'nav.contact': 'संपर्क',
    'nav.cart': 'कार्ट',
    'nav.cartCount': 'कार्ट, {count} सामान',
    'nav.allProducts': 'सभी उत्पाद',

    // ---- pincode check ----
    'pin.label': 'पिनकोड',
    'pin.hint': '6 अंक',
    'pin.check': 'जाँचें',
    'pin.invalid': 'यह पिनकोड जैसा नहीं लग रहा। कृपया 6 अंक लिखिए।',
    'pin.ok': 'खुशखबरी: हम {pincode} पर डिलीवरी करते हैं।',
    'pin.no':
      'माफ़ कीजिए, हम अभी {pincode} पर डिलीवरी नहीं करते। हम सिर्फ़ {state} के भीतर डिलीवरी करते हैं।',

    // ---- footer ----
    'footer.blurb':
      'मोहल्ले की एक छोटी बेकरी। एक ओवन, दो बेकर और एक बिल्ली, जो डिलीवरी खुद करने की ज़िद पर अड़ी है।', // TODO(review-hi): playful tone
    'footer.explore': 'देखें',
    'footer.hours': 'खुलने का समय',
    'footer.hours.v': 'मंगलवार से रविवार, {storeHours}। सोमवार बंद।',
    'footer.contact': 'संपर्क',
    'footer.policies': 'नीतियाँ',
    'footer.privacy': 'कोई ट्रैकर नहीं, कोई कुकी नहीं, अपने आप बजने वाली कोई आवाज़ नहीं।',
    'footer.placeholder': 'नमूना सामग्री: नाम, दाम और संपर्क विवरण उदाहरण मात्र हैं।',
    'policy.shipping': 'शिपिंग',
    'policy.privacy': 'गोपनीयता',
    'policy.terms': 'शर्तें',
    'policy.refund': 'रिफ़ंड',

    // ---- shop ----
    'shop.from': 'से शुरू',
    'shop.size': 'साइज़',
    'shop.qty': 'मात्रा',
    'shop.add': 'कार्ट में डालें',
    'shop.added': 'कार्ट में डाल दिया।',
    'shop.viewCart': 'कार्ट देखें',
    'shop.details': 'विवरण देखें',
    'tag.eggless': 'बिना अंडे का',
    'tag.vegetarian': 'शाकाहारी',
    'tag.vegan': 'वीगन',
    'tag.nuts': 'इसमें मेवे हैं',
    'cat.sourdough.name': 'सोरडो', // TODO(review-hi): "sourdough" has no common Hindi word
    'cat.sourdough.desc': 'धीमे खमीर वाली ब्रेड, कुरकुरी परत के साथ।',
    'cat.milk-bread.name': 'मिल्क ब्रेड और बन',
    'cat.milk-bread.desc': 'नरम, रुई जैसी ब्रेड, पाव और बन।',
    'cat.multigrain.name': 'मल्टीग्रेन और बीजों वाली',
    'cat.multigrain.desc': 'अनाज और बीजों से भरी, रोज़ खाने की पौष्टिक ब्रेड।',
    'cat.focaccia.name': 'फ़ोकाशिया और फ़्लैटब्रेड', // TODO(review-hi): spelling of focaccia
    'cat.focaccia.desc': 'जैतून के तेल वाली ट्रे और भरने के लिए जेब वाली रोटियाँ।',
    'cat.cookies-toast.name': 'कुकीज़ और टोस्ट',
    'cat.cookies-toast.desc': 'चाय में डुबोने के लिए कुरकुरी चीज़ें।',
    'cat.gift-boxes.name': 'गिफ़्ट बॉक्स',
    'cat.gift-boxes.desc': 'काग़ज़ और धागे में लिपटे, देने के लिए तैयार।',

    // ---- shop polish: announcement bar, header, home, menu search, product page ----
    'announce.label': 'दुकान की घोषणाएँ',
    'announce.1': '{freeThreshold} या उससे ज़्यादा के ऑर्डर पर डिलीवरी मुफ़्त',
    'announce.2': 'हर सुबह एक ताज़ा डिलीवरी राउंड, {deliveryHours}',
    'announce.3': 'छोटे बैच, दो बेकर और एक बिल्ली के हाथों बने', // TODO(review-hi): playful tone
    'announce.4': 'न्यूनतम ऑर्डर {minOrder}',
    'announce.pause': 'घोषणाएँ रोकें',
    'announce.play': 'घोषणाएँ चलाएँ',
    'brand.homeLabel': 'Mochi की बेकरी, होम',
    'nav.menuOpen': 'मेन्यू खोलें',
    'nav.menuClose': 'मेन्यू बंद करें',
    'nav.search': 'मेन्यू में खोजें',
    'nav.top': 'ऊपर जाएँ',
    'pin.chip.to': '{pincode} पर डिलीवरी',
    'pin.chip.no': '{pincode} पर डिलीवरी नहीं',
    'pin.chip.check': 'डिलीवरी जाँचें',
    'pin.chip.change': 'बदलें',
    'pin.chip.enter': 'पिनकोड डालें',
    'home.hero.alt': 'लकड़ी के तख़्ते पर रखे तरह-तरह के ब्रेड रोल, कुछ पर बीज लगे हुए।',
    'home.hero.badge': 'Mochi लाएगी घर तक',
    'home.benefit.1.h': 'छोटे बैच में बनी',
    'home.benefit.1.p': 'एक ओवन, दो बेकर, कोई जल्दबाज़ी नहीं।',
    'home.benefit.2.h': 'Mochi के हाथों डिलीवरी',
    'home.benefit.2.p': 'हर सुबह एक राउंड, {deliveryHours}।',
    'home.benefit.3.h': 'मुफ़्त डिलीवरी',
    'home.benefit.3.p': '{freeThreshold} या उससे ज़्यादा के ऑर्डर पर।',
    'home.best.eyebrow': 'सीधे ओवन से',
    'home.cats.eyebrow': 'हर थाली के लिए कुछ',
    'home.story.eyebrow': 'दुकान की मालकिन से मिलिए', // TODO(review-hi)
    'menu.eyebrow': 'हमारा मेन्यू',
    'menu.search.label': 'मेन्यू में खोजें',
    'menu.search.placeholder': 'जैसे "सोरडो" या "कुकीज़"',
    'menu.search.clear': 'खोज हटाएँ',
    'menu.search.count': '{total} में से {shown} उत्पाद दिख रहे हैं',
    'menu.search.none': 'मेन्यू में "{query}" से कुछ नहीं मिला। कोई और शब्द आज़माएँ।',
    'product.crumb': 'ब्रेडक्रम्ब',
    'product.promise.1': 'अगली सुबह डिलीवरी, {deliveryHours}',
    'product.promise.2': '{freeThreshold} या उससे ज़्यादा के ऑर्डर पर डिलीवरी मुफ़्त',
    'product.promise.3': 'छोटे बैच में बनी',

    // ---- home ----
    'meta.home.title': 'Mochi की बेकरी: ताज़ी ब्रेड, छोटे बैच में',
    'meta.home.desc':
      'मोहल्ले की छोटी बेकरी: सोरडो, मिल्क ब्रेड, मल्टीग्रेन, फ़ोकाशिया, कुकीज़ और गिफ़्ट बॉक्स, जिन्हें एक बिल्ली घर तक पहुँचाती है।',
    'home.eyebrow': 'हर सुबह, छोटे बैच में',
    'home.h1': 'धीमी आँच पर सिकी ताज़ी ब्रेड, जिसे एक बिल्ली घर पहुँचाती है।', // TODO(review-hi)
    'home.lede':
      'हम छोटे बैच में सोरडो, मिल्क ब्रेड, मल्टीग्रेन, फ़ोकाशिया और बहुत कुछ बनाते हैं। अपनी ब्रेड चुनिए, ऑर्डर का अनुरोध भेजिए, और अगली सुबह Mochi उसे आपके दरवाज़े तक ले आएगी।',
    'home.cta.menu': 'मेन्यू देखें',
    'home.cta.delivery': 'डिलीवरी कैसे होती है',
    'home.art.alt': 'बिल्ली के कानों वाली एक ब्रेड और उस पर मोम की मुहर।',
    'home.best.h': 'सबसे ज़्यादा पसंद की जाने वाली',
    'home.best.more': 'पूरा मेन्यू देखें',
    'home.cats.h': 'किस्म के हिसाब से चुनें',
    'home.delivery.h': 'हम {state} के भीतर डिलीवरी करते हैं',
    'home.delivery.p':
      'हर सुबह एक चक्कर, {deliveryHours} के बीच। डिलीवरी शुल्क {deliveryFee} है, और {freeThreshold} या उससे ऊपर के ऑर्डर पर मुफ़्त।',
    'home.delivery.link': 'डिलीवरी की जानकारी',
    'home.story.h': 'Mochi से मिलिए',
    'home.story.p1':
      'काउंटर Mochi संभालती है, खमीर उठने पर नज़र वही रखती है, और डिलीवरी की पूरी ज़िम्मेदारी भी उसी की है। सोरडो पर उसकी अपनी राय है, पार्सल पर कोई नहीं।', // TODO(review-hi): humour
    'home.story.p2':
      'बेकिंग बेकर करते हैं। Mochi दुकान की सबसे गरम जगह पर बैठती है, जो उसके हिसाब से काम ही है।', // TODO(review-hi): humour
    'home.story.link': 'हमारे बारे में और पढ़ें',
    'home.lost.h': 'रास्ता भूल गए? Mochi मदद करेगी।',
    'home.lost.p': 'वह खुद अक्सर खो जाती है, इसलिए चीज़ें ढूँढने में माहिर है। ग़लत पता? उसके पीछे चलिए।', // TODO(review-hi): humour
    'home.lost.link': 'एक गुमशुदा पेज पर जाएँ', // TODO(review-hi)

    // ---- menu ----
    'meta.menu.title': 'मेन्यू: Mochi की बेकरी',
    'meta.menu.desc': 'सोरडो, मिल्क ब्रेड, मल्टीग्रेन, फ़ोकाशिया, कुकीज़, टोस्ट और गिफ़्ट बॉक्स, दाम रुपयों में।',
    'menu.h1': 'मेन्यू',
    'menu.lede': 'हर सुबह ताज़ा बनी। दाम रुपयों (₹) में हैं।',
    'menu.allergens':
      'एलर्जी की जानकारी: हर ब्रेड में ग्लूटेन होता है, और कुछ में मेवे, दूध या तिल हो सकते हैं। ऑर्डर से पहले हमसे पूछ लीजिए।',

    // ---- product page ----
    'product.back': 'मेन्यू पर वापस जाएँ',
    'product.related': 'ये भी पसंद आ सकते हैं',
    'product.noscript':
      'कार्ट में डालने के लिए JavaScript ज़रूरी है। आप हमसे संपर्क करके भी ऑर्डर दे सकते हैं: "संपर्क" पेज देखिए।',
    'product.note':
      'सामग्री और एलर्जी की जानकारी: ऑर्डर से पहले कृपया हमसे पूछ लीजिए। इस पेज की जानकारी नमूने की है।',

    // ---- cart ----
    'meta.cart.title': 'आपका कार्ट: Mochi की बेकरी',
    'meta.cart.desc': 'आपकी चुनी हुई ब्रेड, डिलीवरी शुल्क और पिनकोड की जाँच।',
    'cart.h1': 'आपका कार्ट',
    'cart.noscript':
      'कार्ट के लिए JavaScript ज़रूरी है। उसके बिना ऑर्डर देने के लिए कृपया हमसे संपर्क कीजिए: "संपर्क" पेज देखिए।',
    'cart.empty': 'आपका कार्ट खाली है।',
    'cart.emptyCta': 'मेन्यू से कुछ चुनिए',
    'cart.remove': '{name} को कार्ट से हटाएँ',
    'cart.decrease': '{name} एक कम करें',
    'cart.increase': '{name} एक और बढ़ाएँ',
    'cart.removeShort': 'हटाएँ',
    'cart.qtyOf': '{name} की मात्रा',
    'cart.subtotal': 'उप-योग',
    'cart.delivery': 'डिलीवरी',
    'cart.free': 'मुफ़्त',
    'cart.total': 'कुल',
    'cart.freeHint': 'मुफ़्त डिलीवरी के लिए {amount} और जोड़िए।',
    'cart.freeYes': 'आपके ऑर्डर पर डिलीवरी मुफ़्त है।',
    'cart.minWarn': 'कम से कम ऑर्डर {minOrder} का है। आगे बढ़ने के लिए {amount} और जोड़िए।',
    'cart.note.label': 'बेकर के लिए संदेश (ज़रूरी नहीं)',
    'cart.note.hint': 'जैसे: कृपया घंटी न बजाएँ, या दो बार बजाएँ।',
    'cart.pin.h': 'क्या हम आपके इलाके में आते हैं?',
    'cart.checkout': 'ऑर्डर अनुरोध पर आगे बढ़ें',

    // ---- order (checkout) ----
    'meta.order.title': 'ऑर्डर अनुरोध: Mochi की बेकरी',
    'meta.order.desc': 'हमें अपना ऑर्डर अनुरोध भेजिए। ऑनलाइन भुगतान नहीं।',
    'order.h1': 'ऑर्डर अनुरोध',
    'order.lede':
      'यह सिर्फ़ ऑर्डर का अनुरोध है, भुगतान नहीं और पक्का ऑर्डर भी नहीं। जानकारी जाँचिए, फिर हमें भेजिए।',
    'order.region': 'हम सिर्फ़ {state} के भीतर डिलीवरी करते हैं।',
    'order.noscript':
      'इस पेज के लिए JavaScript ज़रूरी है। उसके बिना ऑर्डर देने के लिए कृपया हमसे संपर्क कीजिए: "संपर्क" पेज देखिए।',
    'order.empty': 'आपका कार्ट खाली है, इसलिए अभी ऑर्डर करने के लिए कुछ नहीं है।',
    'order.summary.h': 'आपका ऑर्डर',
    'order.summary.edit': 'कार्ट में सामान बदलें',
    'order.details.h': 'डिलीवरी की जानकारी',
    'order.name.label': 'आपका नाम',
    'order.phone.label': 'मोबाइल नंबर',
    'order.phone.hint': '10 अंक, 6, 7, 8 या 9 से शुरू',
    'order.address.label': 'डिलीवरी का पता',
    'order.address.hint': 'मकान या फ़्लैट, गली, कोई पहचान की जगह',
    'order.pincode.label': 'पिनकोड',
    'order.pincode.hint': '6 अंक',
    'order.slot.label': 'डिलीवरी का पसंदीदा समय',
    'order.slot.choose': 'समय चुनिए',
    'order.note.label': 'बेकर के लिए संदेश (ज़रूरी नहीं)',
    'order.submit': 'मेरा ऑर्डर अनुरोध जाँचें',
    'order.whatsapp': 'WhatsApp पर ऑर्डर भेजें',
    'order.error.summary': 'कृपया चिह्नित खानों को ठीक कीजिए।',
    'order.error.name': 'कृपया अपना नाम बताइए।',
    'order.error.phone': '6, 7, 8 या 9 से शुरू होने वाला 10 अंकों का मोबाइल नंबर लिखिए।',
    'order.error.address': 'कृपया डिलीवरी का पता लिखिए।',
    'order.error.pincode': '6 अंकों का पिनकोड लिखिए।',
    'order.error.pincodeNo':
      'हम अभी इस पिनकोड पर डिलीवरी नहीं करते। हम सिर्फ़ {state} के भीतर डिलीवरी करते हैं।',
    'order.error.slot': 'कृपया डिलीवरी का समय चुनिए।',
    'order.error.min': 'कम से कम ऑर्डर {minOrder} का है। कृपया कार्ट में और सामान जोड़िए।',
    'order.done.local':
      'आपका अनुरोध पूरा लग रहा है, लेकिन यह वेबसाइट अभी उसे भेज नहीं सकती, इसलिए वह हमें मिला नहीं है। कृपया "संपर्क" पेज पर दी गई जानकारी से हमसे संपर्क कीजिए।',
    'order.done.whatsapp':
      'आपका अनुरोध तैयार है। वह अभी हमें मिला नहीं है: "WhatsApp पर ऑर्डर भेजें" दबाइए और वहाँ संदेश भेज दीजिए।',
    'order.sent.whatsapp':
      'WhatsApp आपके ऑर्डर के साथ खुल जाना चाहिए। हमें वह तभी मिलता है जब आप वहाँ भेज दें।',

    // ---- delivery ----
    'meta.delivery.title': 'डिलीवरी: Mochi की बेकरी',
    'meta.delivery.desc': 'हम एक राज्य के भीतर, हर सुबह एक बार, बिल्ली से डिलीवरी करते हैं।',
    'delivery.h1': 'डिलीवरी',
    'delivery.lede': 'हमारी डिलीवरी बिल्ली Mochi हर सुबह {deliveryHours} के बीच एक चक्कर लगाती है।',
    'delivery.where.h': 'हम कहाँ डिलीवरी करते हैं',
    'delivery.where.p':
      'सिर्फ़ {state} के भीतर। हमारी रसोई छोटी है और Mochi के पैर भी, इसलिए हम इससे दूर नहीं जा सकते। अपना पिनकोड डालकर जाँच लीजिए।', // TODO(review-hi): humour
    'delivery.how.h': 'यह कैसे काम करता है',
    'delivery.how.1': 'अपनी ब्रेड कार्ट में डालिए और ऑर्डर का अनुरोध भेजिए।',
    'delivery.how.2': 'हम आपसे पुष्टि करते हैं और समय तय करते हैं।',
    'delivery.how.3': 'हम एक शाम पहले ब्रेड बनाते हैं।',
    'delivery.how.4': 'अगली सुबह Mochi डिलीवरी करती है।',
    'delivery.cost.h': 'शुल्क',
    'delivery.cost.p':
      'डिलीवरी शुल्क {deliveryFee} है, और {freeThreshold} या उससे ऊपर के ऑर्डर पर मुफ़्त। कम से कम ऑर्डर {minOrder} का है।',
    'delivery.cta': 'मेन्यू देखें',

    // ---- about ----
    'meta.about.title': 'हमारे बारे में: Mochi की बेकरी',
    'meta.about.desc': 'मोहल्ले की एक छोटी बेकरी: एक ओवन, दो बेकर और एक बिल्ली।',
    'about.h1': 'बेकरी के बारे में',
    'about.lede': 'एक ओवन, दो बेकर और एक बिल्ली।',
    'about.p1':
      'हम मोहल्ले की एक छोटी-सी बेकरी हैं। काउंटर Mochi संभालती है, खमीर उठने पर नज़र वही रखती है, और डिलीवरी की पूरी ज़िम्मेदारी भी उसी की है।',
    'about.p2':
      'हमारी कोशिश है कि स्थानीय चक्कियों का आटा और अपने हाथों से सँभाला हुआ सोरडो स्टार्टर इस्तेमाल करें, और ब्रेड में क्या है, यह आपको हमेशा बताएँ। जब तक मालिक अपनी कहानी नहीं लिखते, यह पेज नमूने का पाठ है।',
    'about.visit.link': 'हमें ढूँढिए और संपर्क कीजिए',

    // ---- contact ----
    'meta.contact.title': 'संपर्क: Mochi की बेकरी',
    'meta.contact.desc': 'बेकरी कहाँ है, कब खुलती है, और हमसे कैसे संपर्क करें।',
    'contact.h1': 'संपर्क',
    'contact.lede': 'दुकान पर आइए, फ़ोन कीजिए, या हमें संदेश भेजिए।',
    'contact.address': 'पता',
    'contact.phone': 'फ़ोन',
    'contact.whatsapp': 'WhatsApp',
    'contact.email': 'ईमेल',
    'contact.hours': 'खुलने का समय',
    'contact.hours.v': 'मंगलवार से रविवार, {storeHours}। सोमवार बंद (Mochi की छुट्टी)।',
    'contact.soon': 'जल्द ही',
    'contact.form.h': 'हमें संदेश भेजिए',
    'contact.form.name': 'आपका नाम',
    'contact.form.message': 'आपका संदेश',
    'contact.form.email': 'ईमेल से भेजें',
    'contact.form.whatsapp': 'WhatsApp पर भेजें',
    'contact.form.error': 'कृपया अपना नाम और संदेश लिखिए।',
    'contact.form.noRoute': 'ऑनलाइन संदेश की सुविधा अभी शुरू नहीं हुई है। कृपया खुलने के समय में दुकान पर आइए।',
    'contact.form.sent':
      'आपका ईमेल ऐप या WhatsApp आपके संदेश के साथ खुल जाना चाहिए। हमें वह तभी मिलता है जब आप वहाँ भेज दें।',

    // ---- policies (all placeholder text) ----
    'policy.banner':
      'यह सिर्फ़ पेज का ढाँचा दिखाने के लिए नमूना पाठ है। यह असली नीति नहीं है और किसी वकील ने इसे नहीं जाँचा है।',
    'meta.shipping.title': 'शिपिंग: Mochi की बेकरी',
    'meta.shipping.desc': 'कहाँ, कब और कितने में: हमारी डिलीवरी नीति (नमूना)।',
    'shipping.h1': 'शिपिंग नीति',
    'shipping.lede': 'कहाँ, कब और कितने में।',
    'shipping.s1.h': 'हम कहाँ डिलीवरी करते हैं',
    'shipping.s1.p':
      'सिर्फ़ {state} के भीतर, उन पिनकोड पर जहाँ हम जाते हैं। अपना पिनकोड आप डिलीवरी पेज पर जाँच सकते हैं।',
    'shipping.s2.h': 'कब',
    'shipping.s2.p':
      'हर सुबह {deliveryHours} के बीच एक डिलीवरी चक्कर। ऑर्डर अनुरोध में आप पसंदीदा समय चुनते हैं, और हम उसकी पुष्टि करते हैं।',
    'shipping.s3.h': 'कितना खर्च',
    'shipping.s3.p':
      'डिलीवरी शुल्क {deliveryFee} है। {freeThreshold} या उससे ऊपर के ऑर्डर पर यह मुफ़्त है। कम से कम ऑर्डर {minOrder} का है।',
    'meta.privacy.title': 'गोपनीयता: Mochi की बेकरी',
    'meta.privacy.desc': 'यह वेबसाइट क्या सहेजती है और हमें क्या मिलता है (नमूना)।',
    'privacy.h1': 'गोपनीयता नीति',
    'privacy.lede': 'संक्षेप में: बहुत कम।',
    'privacy.s1.h': 'आपके ब्राउज़र में सहेजा गया',
    'privacy.s1.p':
      'आपका कार्ट, आपकी भाषा और जाँचा हुआ पिनकोड इसी ब्राउज़र में सहेजे जाते हैं, ताकि अगली बार मिल जाएँ। जब तक आप ऑर्डर नहीं भेजते, ये आपके डिवाइस पर ही रहते हैं।',
    'privacy.s2.h': 'आप हमें क्या भेजते हैं',
    'privacy.s2.p':
      'अगर आप WhatsApp या ईमेल से ऑर्डर या संदेश भेजते हैं, तो आपका लिखा हमें मिलता है, जिसमें आपका नाम, फ़ोन नंबर और पता शामिल है। हम इसे सिर्फ़ आपके ऑर्डर या सवाल के लिए इस्तेमाल करते हैं।',
    'privacy.s3.h': 'ट्रैकर',
    'privacy.s3.p': 'इस साइट पर कोई एनालिटिक्स, विज्ञापन ट्रैकर या कुकी नहीं है।',
    'meta.terms.title': 'शर्तें: Mochi की बेकरी',
    'meta.terms.desc': 'ऑर्डर देने के बुनियादी नियम (नमूना)।',
    'terms.h1': 'उपयोग की शर्तें',
    'terms.lede': 'ऑर्डर देने के बुनियादी नियम।',
    'terms.s1.h': 'अनुरोध, पक्का ऑर्डर नहीं',
    'terms.s1.p':
      'ऑर्डर का अनुरोध भेजना पक्का ऑर्डर नहीं है। ऑर्डर तब माना जाएगा जब हम आपसे उसकी पुष्टि कर लें।',
    'terms.s2.h': 'दाम और उपलब्धता',
    'terms.s2.p': 'दाम रुपयों में हैं और बदल सकते हैं। ब्रेड छोटे बैच में बनती है, इसलिए कुछ चीज़ें खत्म हो सकती हैं।',
    'terms.s3.h': 'एलर्जी',
    'terms.s3.p':
      'हमारी रसोई में गेहूँ, दूध, मेवे और तिल का इस्तेमाल होता है। अगर आपको कोई एलर्जी है, तो ऑर्डर से पहले हमसे पूछ लीजिए।',
    'meta.refund.title': 'रिफ़ंड: Mochi की बेकरी',
    'meta.refund.desc': 'ऑर्डर में कोई गड़बड़ हो तो क्या होगा (नमूना)।',
    'refund.h1': 'रिफ़ंड नीति',
    'refund.lede': 'कोई गड़बड़ हो तो क्या होगा।',
    'refund.s1.h': 'अगर कुछ गड़बड़ हो',
    'refund.s1.p': 'सामान मिलने के दिन ही हमें बता दीजिए, हम आपसे बदलने या पैसे लौटाने की बात करेंगे।',
    'refund.s2.h': 'ऑर्डर रद्द करना',
    'refund.s2.p': 'हमारे ब्रेड बनाना शुरू करने तक, यानी डिलीवरी से एक शाम पहले तक, आप ऑर्डर रद्द कर सकते हैं।',
    'refund.s3.h': 'जो हम वापस नहीं कर सकते',
    'refund.s3.p': 'आपके लिए खास तौर पर बनी चीज़ें, जैसे मनपसंद गिफ़्ट बॉक्स, वापस नहीं हो सकतीं।',

    // ---- 404 ----
    'meta.404.title': 'पेज नहीं मिला: Mochi की बेकरी',
    'meta.404.desc': 'यह पेज मौजूद नहीं है। Mochi उसे ढूँढ रही है।',
    'nf.h1': 'Mochi रास्ता भूल गई है, और यह पेज भी।', // TODO(review-hi): humour
    'nf.p1':
      'नीचे लिखे पते पर कोई पेज नहीं है। हमारी डिलीवरी बिल्ली पार्सल लेकर निकली थी, लेकिन पेंसिल से लिखा पता धुँधला पड़ गया।',
    'nf.path.label': 'पार्सल पर लिखा पता:',
    'nf.path.fallback': '(JavaScript चालू कीजिए, तो हम वह पता दिखा सकेंगे जो आपने खोला था)',
    'nf.p2': 'शायद लिंक ग़लत टाइप हो गया, या हमने पेज हटा दिया। हमारी असली चीज़ें बस एक टैप दूर हैं।',
    'nf.home': 'होम',
    'nf.order': 'ब्रेड ऑर्डर करें',
    'nf.pages.h': 'जो पेज सच में मौजूद हैं',

    // ---- 404 world (the optional 3D game; src/world). TODO(review-hi): whole block is AI-written ----
    'nf.play.h': 'Mochi को रास्ता ढूँढने में मदद कीजिए',
    'nf.play.p':
      'Mochi एक छोटे-से 3D गाँव में पार्सल पहुँचाने की कोशिश कर सकती है। यह खेल ज़रूरी नहीं है: इस पेज के सारे लिंक इसके बिना भी चलते हैं।',
    'nf.play.button': 'Mochi की डिलीवरी में मदद करें',
    'nf.play.size': 'लगभग {size} MB एक बार डाउनलोड होगा, फिर बिना इंटरनेट भी चलेगा।',
    'nf.play.savedata':
      'आपके ब्राउज़र ने डेटा बचाने को कहा है। खेल लगभग {size} MB डाउनलोड करता है; ठीक लगे तभी शुरू करें।',
    'nf.play.loading': 'गाँव लोड हो रहा है: {pct}%',
    'nf.play.failed': 'खेल लोड नहीं हो पाया। ऊपर के लिंक अब भी काम करते हैं।',
    'world.region': 'Mochi का गाँव (वैकल्पिक खेल)',
    'world.skip': 'खेल छोड़ें: होम जाएँ',
    'world.order': 'ब्रेड ऑर्डर करें',
    'world.exit': 'पेज पर वापस',
    'world.butterfly': 'तितली को बुलाएँ',
    'world.sound.on': 'आवाज़: चालू',
    'world.sound.off': 'आवाज़: बंद',
    'world.note.title': 'पता:',
    'world.note.label': 'पार्सल पर लिखा पता: {path}',
    'world.hint':
      'चलने के लिए WASD या तीर वाली कुंजियाँ, दौड़ने के लिए Shift दबाए रखें। कैमरा घुमाने के लिए खींचें या Q और E दबाएँ। दरवाज़ा खटखटाने के लिए E या Enter। तितली के लिए B।',
    'world.hint.touch':
      'चलने के लिए स्टिक खींचें; दौड़ने के लिए उसे पूरा किनारे तक ले जाएँ। चारों ओर देखने के लिए स्क्रीन पर कहीं और खींचें। दरवाज़े पर खटखटाएँ दबाएँ।',
    'world.hint.close': 'समझ गए',
    'world.prompt': '{house} का दरवाज़ा खटखटाने के लिए E दबाएँ',
    'world.prompt.touch': '{house} का दरवाज़ा',
    'world.prompt.button': 'खटखटाएँ',
    'world.house.home': 'Mochi की बेकरी',
    'world.house.menu': 'मेन्यू',
    'world.house.order': 'ऑर्डर',
    'world.house.delivery': 'डिलीवरी',
    'world.house.about': 'हमारे बारे में',
    'world.forward.match.h': 'यही पता है!',
    'world.forward.match.p': 'धुँधला पता {house} वाले घर से मिलता है। आप शायद यही पेज ढूँढ रहे थे:',
    'world.forward.other.h': 'यह वह घर नहीं है',
    'world.forward.other.p': '{house} वाला घर कहता है कि पार्सल उनका नहीं है, पर आप ज़रूर आ सकते हैं:',
    'world.forward.go': '{page} पर जाएँ',
    'world.forward.close': 'घूमते रहें',
    'world.home.h': 'Mochi घर पहुँच गई!',
    'world.home.p': 'तितली Mochi को बेकरी तक ले आई। पार्सल सुरक्षित है और ओवन अभी भी गरम है।',
    'world.home.go': 'होम पेज पर जाएँ',
    'world.match.good': 'पता {page} जैसा लगता है। {house} वाला घर ढूँढिए।',
    'world.match.none': 'पता इतना धुँधला है कि पढ़ा नहीं जाता। घूमिए, या तितली को बुलाइए।',
    'world.guide.appear': 'एक चमकती तितली आई है। उसके पीछे-पीछे घर चलिए।',
    'world.guide.wait': 'तितली Mochi का इंतज़ार कर रही है।',
    'world.near': 'Mochi {house} वाले घर के पास है।',
    'world.near.door': 'Mochi {house} के दरवाज़े पर है। खटखटाने के लिए E दबाएँ।',
    'world.postbox.prompt': 'खोए ख़तों की डाकपेटी खोलने के लिए E दबाएँ',
    'world.postbox.touch': 'खोए ख़तों की डाकपेटी',
    'world.secret.prompt': 'कुएँ के पीछे देखने के लिए E दबाएँ',
    'world.secret.found': 'सितारे जैसी ब्रेड! Mochi की गुप्त रेसिपी: एक चुटकी चाँदनी।',
    'world.ready': 'Mochi तैयार है। यह खेल वैकल्पिक है।',
    'world.error': 'खेल में कुछ गड़बड़ हो गई। लिंक अब भी काम करते हैं।',
    // ---- guestbook: the lost-letters postbox ----
    // TODO(review-hi): all gb.* strings were written by an AI model; have a native speaker read them.
    'gb.h': 'खोई हुई चिट्ठियाँ',
    'gb.intro':
      'अगली खोई हुई आत्मा के लिए डाकपेटी में एक छोटा सा संदेश छोड़िए। संदेश सबको दिखते हैं, इसलिए कृपया प्यार से लिखिए।',
    'gb.nojs': 'डाकपेटी के लिए JavaScript चाहिए। चिट्ठियाँ पढ़ने और छोड़ने के लिए इसे चालू कीजिए।',
    'gb.loading': 'डाकपेटी खुल रही है…',
    'gb.notes.label': 'ताज़ा संदेश',
    'gb.empty': 'अगली खोई हुई आत्मा के लिए पहला संदेश आप छोड़िए',
    'gb.anon': 'एक खोया हुआ मुसाफ़िर',
    'gb.form.label': 'संदेश छोड़िए',
    'gb.name.label': 'आपका नाम (वैकल्पिक)',
    'gb.text.label': 'आपका संदेश',
    'gb.text.placeholder': 'अगली खोई हुई आत्मा को नमस्ते कहिए…',
    'gb.counter': '{left} अक्षर बाकी',
    'gb.counter.aria': 'आपके संदेश में {left} अक्षर बाकी हैं',
    'gb.send': 'भेजिए',
    'gb.sending': 'भेजा जा रहा है…',
    'gb.status.sent': 'आपका संदेश डाकपेटी में पहुँच गया। धन्यवाद!',
    'gb.status.rate': 'एक साथ बहुत चिट्ठियाँ हो गईं। दोबारा भेजने से पहले थोड़ा रुकिए।',
    'gb.status.invalid.text': 'कृपया 1 से {max} अक्षर का संदेश लिखिए, बिना लिंक और बुरे शब्दों के।',
    'gb.status.invalid.name': 'कृपया नाम जाँचिए: अधिकतम {max} अक्षर, कोई लिंक नहीं।',
    'gb.status.closed': 'डाकपेटी अभी बंद है। कृपया थोड़ी देर बाद फिर कोशिश कीजिए।',
    'gb.status.offline': 'आप ऑफ़लाइन हैं। सहेजे हुए संदेश पढ़ सकते हैं, पर इंटरनेट लौटने तक भेजना बंद है।',
    'gb.status.saved': 'इस डिवाइस पर सहेजे गए संदेश दिख रहे हैं।',
  },
};
