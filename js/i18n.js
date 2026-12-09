/* ON THIS DAY — translations (he / en) */
(function (g) {
  'use strict';

  const STR = {
    he: {
      title: 'ON THIS DAY — מה קרה בעולם ביום הזה?',
      eyebrow: 'פלטפורמת ההיסטוריה האינטראקטיבית',
      heroSub:
        'בחרו כל תאריך וגלו מה קרה בעולם באותו יום: אירועים היסטוריים, ישראל, ספורט, משחקים, קולנוע, מוזיקה, מדע וטכנולוגיה — ממקורות אמינים, עם קישור לכל מקור.',
      month: 'חודש',
      day: 'יום',
      year: 'שנה (לא חובה)',
      yearPh: 'לדוגמה 1948',
      search: 'גלו מה קרה',
      today: 'היום',
      random: 'תאריך אקראי',
      history: 'היסטוריית חיפושים',
      clearHistory: 'נקה',
      historyEmpty: 'החיפושים האחרונים שלכם יופיעו כאן.',
      langToggle: 'English',
      langToggleLabel: 'Switch to English',
      share: 'שיתוף',
      shareDay: 'שתפו את התוצאות',
      copyLink: 'העתקת קישור',
      copied: 'הקישור הועתק',
      copiedText: 'הטקסט הועתק',
      nativeShare: 'שיתוף במכשיר…',
      loadMore: 'הצג עוד',
      retry: 'נסו שוב',
      loading: 'טוען מידע מ-Wikipedia…',
      source: 'מקור',
      readMore: 'קרא עוד',
      sourceWikipedia: 'Wikipedia',
      daySourceLink: 'עמוד התאריך ב-Wikipedia',
      itemsCount: '{n} פריטים',
      itemsOne: 'פריט אחד',
      yearsAgo: 'לפני {n} שנים',
      yearAgoOne: 'לפני שנה',
      thisYear: 'השנה',
      bce: 'לפנה״ס',
      filteredByYear: 'מסונן לפי שנה {y}',
      clearYear: 'הסר סינון שנה',
      nearbyYears: 'שנים קרובות עם מידע לתאריך זה:',
      empty:
        'לא נמצא מידע אמין עבור הבחירה הזו. האתר מציג רק מידע ממקורות מאומתים ולא ממציא אירועים.',
      emptyYear:
        'לא נמצאו רשומות מאומתות בשנה {y} לתאריך הזה.',
      error:
        'לא הצלחנו לטעון נתונים מ-Wikipedia. בדקו את החיבור לאינטרנט ונסו שוב.',
      fallbackNote:
        'מידע בעברית לתאריך זה אינו זמין בממשק של Wikipedia. מוצג תוכן מ-Wikipedia באנגלית, עם קישורים לערכים בעברית כשהם קיימים.',
      categoriesNote:
        'הסיווג לקטגוריות (ישראל, ספורט, משחקים, קולנוע, מוזיקה, טכנולוגיה) מבוסס על מילות מפתח בתיאורי Wikipedia ועלול לכלול אי-דיוקים. הטקסט והקישורים הם המקור המחייב.',
      attribution:
        'התוכן מגיע מ-Wikipedia / Wikimedia ומופץ ברישיון CC BY-SA 4.0. כל פריט מקושר לערך המקור.',
      translate: 'תרגם לעברית',
      showOriginal: 'הצג מקור באנגלית',
      translating: 'מתרגם…',
      translateAll: 'תרגם הכול לעברית',
      showAllOriginal: 'הצג הכול באנגלית',
      translateNote: 'תרגום אוטומטי, עלול להיות לא מדויק',
      translateFail: 'התרגום נכשל, נסו שוב בעוד רגע',
      dateInvalid: 'תאריך לא תקין',
      yearInvalid: 'הזינו שנה תקינה (1–{max}) או השאירו ריק.',
      kind: { event: 'אירוע', birth: 'נולד/ה', death: 'הלך/ה לעולמו', holiday: 'חג / אזכרה' },
      tabs: {
        highlights: 'נבחרים',
        events: 'אירועים היסטוריים',
        israel: 'ישראל',
        sports: 'ספורט',
        games: 'משחקי מחשב',
        film: 'סרטים וסדרות',
        music: 'מוזיקה ואלבומים',
        tech: 'טכנולוגיה והמצאות',
        births: 'נולדו בתאריך',
        deaths: 'הלכו לעולמם',
        holidays: 'חגים ואזכרות',
        timeline: 'ציר זמן'
      },
      eras: {
        ancient: 'העת העתיקה (עד שנת 500)',
        medieval: 'ימי הביניים (500–1499)',
        c: 'המאה ה-{n}'
      },
      footerTag: 'מה קרה בעולם ביום הזה — היסטוריה אמיתית, לא פחות.',
      skip: 'דלג לתוכן',
      themeColor: '#0a0a0a'
    },
    en: {
      title: 'ON THIS DAY — What happened in the world on this date?',
      eyebrow: 'The interactive history platform',
      heroSub:
        'Pick any date and discover what happened in the world that day: history, Israel, sports, games, film & TV, music, science and technology — from reliable sources, with a link for every item.',
      month: 'Month',
      day: 'Day',
      year: 'Year (optional)',
      yearPh: 'e.g. 1948',
      search: 'Discover',
      today: 'Today',
      random: 'Random date',
      history: 'Search history',
      clearHistory: 'Clear',
      historyEmpty: 'Your recent searches will appear here.',
      langToggle: 'עברית',
      langToggleLabel: 'מעבר לעברית',
      share: 'Share',
      shareDay: 'Share these results',
      copyLink: 'Copy link',
      copied: 'Link copied',
      copiedText: 'Text copied',
      nativeShare: 'Share on device…',
      loadMore: 'Show more',
      retry: 'Try again',
      loading: 'Loading from Wikipedia…',
      source: 'Source',
      readMore: 'Read more',
      sourceWikipedia: 'Wikipedia',
      daySourceLink: 'Date page on Wikipedia',
      itemsCount: '{n} items',
      itemsOne: '1 item',
      yearsAgo: '{n} years ago',
      yearAgoOne: '1 year ago',
      thisYear: 'This year',
      bce: 'BCE',
      filteredByYear: 'Filtered to year {y}',
      clearYear: 'Remove year filter',
      nearbyYears: 'Nearby years with records for this date:',
      empty:
        'No reliable information was found for this selection. This site only shows verified sources and never invents events.',
      emptyYear: 'No verified records were found for this date in {y}.',
      error:
        'We could not load data from Wikipedia. Check your connection and try again.',
      fallbackNote: '',
      categoriesNote:
        'Category tabs (Israel, sports, games, film, music, technology) are matched by keywords in Wikipedia descriptions and may be imperfect. The text and linked article are the authoritative source.',
      attribution:
        'Content comes from Wikipedia / Wikimedia and is licensed under CC BY-SA 4.0. Every item links to its source article.',
      translate: 'Translate to Hebrew',
      showOriginal: 'Show original',
      translating: 'Translating…',
      translateAll: 'Translate all to Hebrew',
      showAllOriginal: 'Show all in English',
      translateNote: 'Machine translation, may be inaccurate',
      translateFail: 'Translation failed, please try again',
      dateInvalid: 'Invalid date',
      yearInvalid: 'Enter a valid year (1–{max}) or leave it empty.',
      kind: { event: 'Event', birth: 'Born', death: 'Died', holiday: 'Holiday / observance' },
      tabs: {
        highlights: 'Highlights',
        events: 'Historical events',
        israel: 'Israel',
        sports: 'Sports',
        games: 'Video games',
        film: 'Film & TV',
        music: 'Music & albums',
        tech: 'Tech & inventions',
        births: 'Born on this day',
        deaths: 'Deaths',
        holidays: 'Holidays',
        timeline: 'Timeline'
      },
      eras: {
        ancient: 'Antiquity (to 500)',
        medieval: 'Middle Ages (500–1499)',
        c: '{n} century'
      },
      footerTag: 'What happened in the world on this day — real history, nothing less.',
      skip: 'Skip to content',
      themeColor: '#0a0a0a'
    }
  };

  const HE_MONTH_IN = [
    'בינואר', 'בפברואר', 'במרץ', 'באפריל', 'במאי', 'ביוני',
    'ביולי', 'באוגוסט', 'בספטמבר', 'באוקטובר', 'בנובמבר', 'בדצמבר'
  ];
  const EN_MONTH = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  function t(lang, path, vars) {
    const parts = path.split('.');
    let cur = STR[lang] || STR.en;
    for (const p of parts) {
      cur = cur == null ? undefined : cur[p];
    }
    if (cur == null) {
      cur = STR.en;
      for (const p of parts) cur = cur == null ? undefined : cur[p];
    }
    if (typeof cur !== 'string') return path;
    return vars ? cur.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : '')) : cur;
  }

  /** Wikipedia article title of a calendar day in the given language. */
  function dayArticleTitle(lang, m, d) {
    return lang === 'he' ? d + ' ' + HE_MONTH_IN[m - 1] : EN_MONTH[m - 1] + ' ' + d;
  }

  g.OTD_I18N = { STR, t, dayArticleTitle };
})(typeof window !== 'undefined' ? window : globalThis);
