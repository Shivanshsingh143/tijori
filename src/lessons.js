const LESSONS = {
  en: [
    ['What is a girvi?', 'A customer leaves jewellery with the shop as security and takes a loan. The shop keeps the jewellery safely and returns it when the loan and interest are paid. In this app one girvi is one deal: one customer, one or more items and one loan.'],
    ['Principal, interest and total', 'Principal (मूलधन) is the loan still owed. Interest (ब्याज) is the charge for using that money. Total outstanding is the two added together. The app works out these figures from the original girvi and its payments each time, so they cannot drift.'],
    ['Simple and compound interest', 'Simple interest is always charged on the principal. On ₹1,00,000 at 2% per month for 3 months it is ₹2,000 × 3 = ₹6,000. In compound interest, unpaid interest joins the principal, so interest is charged on interest too: 1,00,000 × 1.02 × 1.02 × 1.02 − 1,00,000 = ₹6,120.80. Try both in the calculator above.'],
    ['What happens to part of a month?', 'Shops follow different customs. A full month: even one extra day counts as a month. Half month: up to 15 days counts as half. Actual days: only the days used are charged, with 30 days taken as one month. Choose your custom in Settings, Interest rules.'],
    ['When does a principal payment reduce interest?', 'Each month (or half month, or day) is charged on the principal standing when it starts. If the customer pays back principal in the middle of a month that is already charged, the lower principal counts from the next month. With actual days, it counts from the next day.'],
    ['Where does a payment go?', 'Normally interest is cleared first and the rest reduces the principal. You can also choose only interest, only principal, or divide it yourself. Extra interest money is kept as an advance.'],
    ['Gross weight, net weight and rate', 'Gross weight is the whole item. Net weight is the metal only, without stones, beads or thread. 24K is about 99.9% gold, 22K about 91.6% and 18K is 75%. Value is net weight × rate per gram, so enter the rate for that purity.'],
    ['Value and loan limit', 'The loan should be less than the value of the jewellery, so the shop is safe if prices fall. The app warns you when the loan is above the percentage you set.'],
    ['Partial release', 'When there are many items, the customer may take back some of them. The app asks for all interest, and enough principal that the balance is not more than the loan on the items that stay. Only the owner can allow an exception, with a reason.'],
    ['Wrong entry?', 'A payment is never deleted. Open it and choose Reverse; both entries stay in the records. A girvi without payments can be cancelled by the owner. This keeps your books honest if there is ever a dispute.'],
    ['Moving from your old register', 'Open New girvi, pick or add the customer, and use the original date from the register. Put the old number in “Old register no.”. Then enter earlier payments with their own dates, oldest first. Interest will come out up to today.'],
    ['Backup: the most important habit', 'All records are only on this device. If it is lost, broken or its browser data is cleared, they are gone. Save a backup file every week and keep it on another device. Remember the backup password.'],
    ['What needs internet?', 'Customers, girvi, interest, payments, release, receipts, reports and backup files work without internet. WhatsApp needs internet. Speaking may need internet, depending on the phone.']
  ],
  hi: [
    ['गिरवी क्या है?', 'ग्राहक अपने गहने दुकान में जमानत के रूप में रखकर लोन लेता है। दुकान गहने संभालकर रखती है और लोन व ब्याज चुकने पर लौटा देती है। इस ऐप में एक गिरवी का मतलब एक सौदा है: एक ग्राहक, एक या ज़्यादा गहने और एक लोन।'],
    ['मूलधन, ब्याज और कुल बाकी', 'मूलधन वह लोन है जो अभी बाकी है। ब्याज उस पैसे के इस्तेमाल का शुल्क है। दोनों का जोड़ कुल बाकी है। ऐप हर बार असली गिरवी और जमा से हिसाब निकालता है, इसलिए गड़बड़ी नहीं होती।'],
    ['साधारण और चक्रवृद्धि ब्याज', 'साधारण ब्याज हमेशा मूलधन पर लगता है। ₹1,00,000 पर 2% महीना, 3 महीने: ₹2,000 × 3 = ₹6,000। चक्रवृद्धि में बाकी ब्याज मूलधन में जुड़ता है, यानी ब्याज पर भी ब्याज: 1,00,000 × 1.02 × 1.02 × 1.02 − 1,00,000 = ₹6,120.80। ऊपर कैलकुलेटर में दोनों देखें।'],
    ['अधूरे महीने का क्या होता है?', 'हर दुकान का रिवाज अलग है। पूरा महीना: एक दिन ज़्यादा भी हो तो पूरा महीना। आधा महीना: 15 दिन तक आधा। असली दिन: जितने दिन, उतना ब्याज; 30 दिन का एक महीना। अपना रिवाज सेटिंग के ब्याज के नियम में चुनें।'],
    ['मूलधन जमा करने पर ब्याज कब घटता है?', 'हर महीने (या आधे महीने, या दिन) का ब्याज उसके शुरू में बाकी मूलधन पर लगता है। महीने के बीच में मूलधन जमा हो तो कम मूलधन अगले महीने से गिना जाता है। असली दिन वाले नियम में अगले दिन से।'],
    ['जमा पैसा कहां जाता है?', 'आम तौर पर पहले ब्याज चुकता है और बचा पैसा मूलधन घटाता है। आप सिर्फ़ ब्याज, सिर्फ़ मूलधन या अपने हिसाब से बांट भी सकते हैं। ज़्यादा दिया ब्याज एडवांस में रहता है।'],
    ['कुल वज़न, शुद्ध वज़न और भाव', 'कुल वज़न पूरे गहने का है। शुद्ध वज़न सिर्फ़ धातु का, बिना नग, मोती या धागे के। 24K में करीब 99.9%, 22K में करीब 91.6% और 18K में 75% सोना होता है। कीमत = शुद्ध वज़न × प्रति ग्राम भाव, इसलिए उसी शुद्धता का भाव डालें।'],
    ['कीमत और लोन की सीमा', 'लोन गहने की कीमत से कम होना चाहिए, ताकि भाव गिरने पर दुकान सुरक्षित रहे। आपकी तय सीमा से ज़्यादा लोन होने पर ऐप चेतावनी देता है।'],
    ['कुछ गहने छुड़ाना', 'कई गहने हों तो ग्राहक कुछ वापस ले सकता है। ऐप पूरा ब्याज और इतना मूलधन मांगता है कि बाकी रकम बचे गहनों के लोन से ज़्यादा न रहे। छूट सिर्फ़ मालिक, कारण लिखकर दे सकता है।'],
    ['गलत एंट्री हो गई?', 'जमा कभी मिटाई नहीं जाती। उसे खोलकर उलटी एंट्री करें; दोनों रिकॉर्ड में रहती हैं। जिस गिरवी में जमा नहीं है उसे मालिक रद्द कर सकता है। विवाद होने पर आपका हिसाब साफ़ रहता है।'],
    ['पुराने रजिस्टर से लाना', 'नई गिरवी खोलें, ग्राहक चुनें और रजिस्टर की असली तारीख डालें। पुराना नंबर भी लिखें। फिर पुरानी जमा उनकी तारीख से डालें, सबसे पुरानी पहले। आज तक का ब्याज निकल आएगा।'],
    ['बैकअप: सबसे ज़रूरी आदत', 'सारा रिकॉर्ड सिर्फ़ इसी डिवाइस में है। यह खो जाए, टूट जाए या ब्राउज़र का डेटा मिट जाए तो रिकॉर्ड चला जाएगा। हर हफ़्ते बैकअप लें और दूसरे डिवाइस में रखें। बैकअप का पासवर्ड याद रखें।'],
    ['इंटरनेट कहां चाहिए?', 'ग्राहक, गिरवी, ब्याज, जमा, छुड़ाना, रसीद, रिपोर्ट और बैकअप बिना इंटरनेट चलते हैं। WhatsApp को इंटरनेट चाहिए। बोलकर लिखने में फ़ोन के हिसाब से इंटरनेट लग सकता है।']
  ]
};
