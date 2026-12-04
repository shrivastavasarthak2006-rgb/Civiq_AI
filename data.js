/* Mock data — saare reports demo ke liye hain, koi real AI/OCR nahi. */

window.CIVIQ_CASES = {
  loan: {
    title: "Instant Cash App Loan Agreement",
    desc: "Is agreement mein high-cost fees aur privacy permissions dono concern create kar rahe hain.",
    category: "BANK & LOAN FRAUD",
    confidence: 92,
    score: 88,
    level: "high",
    levelLabel: "High Risk / Kathin Khatra",
    question: "Kya yeh 7 din wala loan app legal hai? ₹10,000 manga tha, ₹6,500 mila!",
    flags: {
      red: {
        title: "Khatra / Red Flag",
        items: [
          "APR 320% tak pahunch raha hai — processing fee pehle hi kaat li gayi hai.",
          "App full gallery aur contact list maang raha hai, par RBI NBFC number nahi dikhta.",
          "7-day default penalty mein aggressive recovery clauses likhe hain."
        ]
      },
      yellow: {
        title: "Dhyan Dein / Yellow Flag",
        items: [
          "Grievance officer ka naam aur India ka registered office address missing hai.",
          "Arbitration venue Hong Kong diya hai, India consumer forum nahi."
        ]
      },
      green: {
        title: "Surakshit / Green Flag",
        items: ["UPI payment ID Indian commercial bank escrow account se match karta hai."]
      }
    },
    nextLead: "Turant cybercrime.gov.in par report karein. Kisi third-party link se payment na karein aur contacts access revoke karein.",
    next: [
      "App ke screenshots, SMS aur payment proof save karein.",
      "1930 par call karke fraud report number lein.",
      "App permissions band karein — contacts, gallery aur microphone."
    ]
  },

  solar: {
    title: "PM Surya Ghar Subsidy Message",
    desc: "WhatsApp par aaya 'free solar panel' message — official portal se match karna zaroori hai.",
    category: "SARKARI YOJANA",
    confidence: 87,
    score: 64,
    level: "mid",
    levelLabel: "Medium Risk / Savdhaan",
    question: "WhatsApp par message aaya ki PM Surya Ghar mein ₹5,000 registration dene par free solar panel milega. Sach hai?",
    flags: {
      red: {
        title: "Khatra / Red Flag",
        items: [
          "Registration fee UPI par personal number par maangi ja rahi hai — official portal par koi fee nahi.",
          "Link .xyz domain par hai, pmsuryaghar.gov.in nahi."
        ]
      },
      yellow: {
        title: "Dhyan Dein / Yellow Flag",
        items: [
          "Message mein 'sirf aaj last date' ka urgency pressure hai.",
          "Subsidy amount scheme ke official slab se alag bataya gaya hai."
        ]
      },
      green: {
        title: "Surakshit / Green Flag",
        items: ["PM Surya Ghar scheme asli hai — par apply sirf official portal ya DISCOM se karein."]
      }
    },
    nextLead: "Is link par details ya paise na bhejein. Scheme ki sachchai sirf official portal par verify karein.",
    next: [
      "pmsuryaghar.gov.in par khud type karke jaayein.",
      "Apne local DISCOM office se installer vendor ki list confirm karein.",
      "Message ko WhatsApp par 'Report' karein aur 1930 par jaankari dein."
    ]
  },

  rental: {
    title: "11-Month Rental Agreement",
    desc: "Owner ne deposit deduction aur lock-in terms par kuch clauses daale hain jo ek baar padhne layak hain.",
    category: "DASTAVEZ CHECK",
    confidence: 90,
    score: 42,
    level: "low",
    levelLabel: "Low-Medium / Thoda Dhyan",
    question: "Owner bol raha hai 11 month agreement mein deposit ka 2 month deduction fix hai.",
    flags: {
      red: {
        title: "Khatra / Red Flag",
        items: ["Deposit ka 2 mahine ka rent 'fix deduction' ke naam par kaatna — actual damage ke bina allowed hona chahiye nahi."]
      },
      yellow: {
        title: "Dhyan Dein / Yellow Flag",
        items: [
          "6 mahine ka lock-in hai, par owner kisi bhi time 15 din ke notice par khaali kara sakta hai.",
          "Rent har saal 15% badhne ka clause hai — state rent norms se compare karein.",
          "Society maintenance kaun dega, clearly likha nahi hai."
        ]
      },
      green: {
        title: "Surakshit / Green Flag",
        items: [
          "Agreement 11 mahine ka hai aur stamp paper par register hone ka mention hai.",
          "Owner ka ID aur property address clearly diya hua hai."
        ]
      }
    },
    nextLead: "Sign karne se pehle clauses badalwane ki baat karein aur sab kuch likhit mein lein.",
    next: [
      "Deduction ko 'actual damage ke hisaab se, receipts ke saath' likhwayein.",
      "Move-in ke din ghar ki photos/video date ke saath save karein.",
      "Lock-in aur notice period dono taraf ke liye barabar karwayein."
    ]
  }
};

window.CIVIQ_I18N = {
  hi: {
    lang: "हिन्दी",
    tagline: "समझो. बचो. आगे बढ़ो.",
    nav_ask: "CIVIQ से पूछें", nav_report: "आपकी रिपोर्ट", nav_help: "मदद केंद्र",
    status_ready: "डेमो वर्कस्पेस तैयार · आपके डेटा की प्राइवेसी पहले",
    badge_voice: "वॉइस-फर्स्ट मदद",
    hero_1: "बात समझ नहीं आ रही?", hero_2: "बोलकर पूछो.",
    hero_sub: "लोन एग्रीमेंट, सरकारी स्कीम या कोई उलझा हुआ मैसेज — अपनी भाषा में बताइए। CIVIQ आपको सरल अगला कदम समझाता है।",
    mic_title: "बोलकर पूछो", mic_sub: "टैप करके अपनी बात कहिए",
    ask_eyebrow: "या टाइप करके पूछें", ask_title: "आपका सवाल, सरल जवाब",
    no_save: "डेमो में कुछ सेव नहीं होता", check: "चेक करो",
    drop_title: "डॉक्यूमेंट स्कैन करें", drop_sub: "PDF, फोटो या टेक्स्ट यहाँ डालें",
    paths_eyebrow: "आप किस चीज़ को लेकर परेशान हैं?", paths_title: "एक भरोसेमंद रास्ता चुनिए",
    instant_cases: "तुरंत डेमो केस",
    report_title: "आपके सवाल का ब्रेकडाउन",
    loading_title: "डॉक्यूमेंट को ध्यान से देख रहे हैं…",
    loading_sub: "लाल, पीले और हरे संकेतों को सरल भाषा में छांट रहे हैं।",
    signals_title: "संकेतों को समझिए", next_title: "अब क्या करें? (अगला कदम)",
    act_listen: "आवाज़ में सुनें", act_save: "रिपोर्ट सेव करें", act_share: "WhatsApp पर भेजें",
    samples_title: "तुरंत डेमो के लिए एक केस चुनिए"
  }
};
