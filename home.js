// roartransfer.com home page (moved out of index.html on 8 Nov 2026 so browsers keep it)
(function () {
  // a picture that did not load goes away, or gives its place to the one named in data-gone (no on...="" in the HTML: dev/csp.js)
  document.addEventListener('error', function (e) { var t = e.target, g = t && t.tagName === 'IMG' && t.getAttribute('data-gone'); if (g == null || g === false) return; t.removeAttribute('data-gone'); if (g) t.src = g; else t.remove() }, true)
  // RoarMe's own project and public key (src/lib.js); what each person may write is enforced by the database
  var URL_ = 'https://bzmjhbnwhdwmncxkqkdl.supabase.co'
  var KEY = 'sb_publishable_7mQ3e0NH5lCmdoIKx2-FUA_EgCoXx9X'
  var BUCKET = 'roar-transfers'
  var MAX = 3 * 1024 * 1024 * 1024
  var DAYS = 1, mode = 'link'
  // Free (Alex, 21 Oct): 1 day up to 5 GB, or 3 days up to 3 GB; 7 days up to 1 GB since 23 Oct
  var GB = 1024 * 1024 * 1024
  // without an account (Alex, 21 Oct): link only, 24 hours, up to 1 GB, 3 transfers a day (roartransfer-r2 GUEST)
  // Pro (Alex, 26 Dec 2026): one space of 500 GB for the Studio and the transfers; a transfer is up to 200 GB, or what is left
  // of it, for 1, 3, 7 days or the days left of what they paid for (a yearly one: 30 days and 3 months too). The numbers
  // come with roartransfer-r2 'pro' (space: left, limit, days, most, until)
  var spaceNow = function () { return (pro && pro.space) || { left: 50e9, limit: 500e9, days: [1, 3, 7], most: 7, until: null } }
  var isProNow = function () { return !!user && !!pro }
  var wantBrand = false // the page was opened on #brand (the Studio's tab bar links there): go there once Pro is known
  var wantDrive = false // the page was opened on #drive: go there once Pro or admin is known
  // MyDrive was there last time on this device: open it at once and put it right when the answer comes, so the card does not change shape a moment later (Alex, 2 Dec: "something kicks")
  var proHint = false, proKnown = false
  try { proHint = !!(JSON.parse(localStorage.getItem('rt-nav') || '{}').d) } catch (e) {}
  // one transfer is up to 200 GB, or what is left of the space when that is less (Alex, 26 Dec)
  var SEND_MAX = 200e9, sendCap = function () { return Math.min(spaceNow().left, SEND_MAX) }
  var lim = function () { return isProNow() ? sendCap() : limG() * GB }
  var limG = function () { return !user ? 1 : isProNow() ? Math.floor(sendCap() / (sendCap() < 1e10 ? 1e8 : 1e9)) / (sendCap() < 1e10 ? 10 : 1) : DAYS === 1 ? 5 : DAYS === 7 ? 1 : 3 }
  var guestLeft = null
  var PIECE = 6 * 1024 * 1024
  var TUS = URL_.replace('.supabase.co', '.storage.supabase.co') + '/storage/v1/upload/resumable'
  // the download page every RoarTransfer link opens (RoarMe's ?t=, src/transfer.jsx TransferPage)
  // (the site's own one; a copy opened elsewhere, as in a local test, links to the live page)
  var PAGE = 'https://roartransfer.com/'
  // the bridge to Cloudflare R2: signs each piece, makes the link (supabase/functions/roartransfer-r2 in roarme)
  var FN = URL_ + '/functions/v1/roartransfer-r2'

  var EL = {
    'out': 'Αποσύνδεση',
    'in.title': 'Μεγάλα αρχεία, <b>ένας σύνδεσμος</b>.', 'in.buy': 'Συνδέσου για <b>να πάρεις το Pro</b>.', 'tag': 'Στείλε μεγάλα αρχεία – Δωρεάν & με ασφάλεια', 'clean': 'Χωρίς διαφημίσεις. Κανένα AI δεν εκπαιδεύεται με τα αρχεία σου.',
    'in.email': 'Email', 'in.pass': 'Κωδικός', 'in.go': 'Σύνδεση',
    'gt.sub': 'Κάποιος σου έστειλε ένα αρχείο με το RoarTransfer.', 'gt.go': 'Λήψη', 'gt.send': 'Στείλε κι εσύ αρχεία', 'gb.t': 'Το πήρες; Σειρά σου.', 'gb.p': 'Στείλε κι εσύ μεγάλα αρχεία δωρεάν, ως 5 GB, με έναν κοντό σύνδεσμο. Ως 1 GB χωρίς λογαριασμό.', 'gb.go': 'Στείλε αρχεία δωρεάν',
    'pk.title': 'Στείλε<b>Μεγάλα</b>Αρχεία', 'pk.drop': 'Άφησε τα αρχεία σου εδώ', 'pk.or': 'ή πάτα για να τα διαλέξεις',
    'pk.go': 'Αποστολή', 'st.how': 'Πώς θες να το στείλεις;', 'st.long': 'Για πόσο να μείνει;', 'op.more': 'Περισσότερες επιλογές', 'op.mail': 'Email', 'op.link': 'Link', 'op.d1': '1 μέρα', 'op.d1s': 'ως 5 GB', 'op.d3': '3 μέρες', 'op.d3s': 'ως 3 GB', 'op.dls': 'Κάθε αρχείο κατεβαίνει ως 5 φορές.', 'op.d7': '7 μέρες', 'op.d7s': 'ως 1 GB', 'op.eco': 'Η πιο πράσινη επιλογή είναι και η πιο μεγάλη: τα περισσότερα αρχεία παραλαμβάνονται την ίδια μέρα, οπότε ένα link μιας μέρας μένει λιγότερο στους servers μας και χωράει ως 5 GB.', 'op.notify': 'Στείλε μου email όταν κατέβει', 'op.pc': 'Να μείνει μόνο στο pCloud μου', 'op.pay': 'Κλειδωμένο ως την πληρωμή',
    'ios.tip': 'Για το πρωτότυπο βίντεο, διάλεξε «Επιλογή αρχείου» και όχι «Βιβλιοθήκη φωτογραφιών»: το iPhone μικραίνει τα βίντεο της βιβλιοθήκης.', 'pay.h': 'Σχεδόν έτοιμα', 'pay.p': 'Τα αρχεία σας είναι έτοιμα. Θα ανοίξουν μόλις ολοκληρωθεί η εξόφληση. Σας ευχαριστούμε για την εμπιστοσύνη.', 'pay.o': 'Your files are ready. They will open as soon as the final payment is settled. Thank you for trusting us.',
    'up.keep': 'Κράτα τη σελίδα ανοιχτή ώσπου να τελειώσει. Αν πέσει η σύνδεση, συνεχίζει από εκεί που σταμάτησε.', 'up.stop': 'Διακοπή',
    'dn.all': 'Αντιγραφή link', 'dn.share': 'Κοινοποίηση', 'dn.mail': 'Email', 'dn.again': 'Στείλε κι άλλα αρχεία',
    'cr': 'Ένα καρέ από', 'in.name': 'Το όνομά σου', 'in.forgot': 'Ξέχασα κωδικό', 'in.or': 'ή', 'pw.title': 'Νέος <b>κωδικός</b>.', 'pw.label': 'Νέος κωδικός', 'pw.go': 'Αποθήκευση και σύνδεση', 'lg.price': 'Τιμές', 'lg.priv': 'Πολιτική Απορρήτου', 'lg.terms': 'Όροι Χρήσης', 'agree': 'Συνεχίζοντας αποδέχεσαι τους <a href="terms/">Όρους</a> και την <a href="privacy/">Πολιτική Απορρήτου</a>.', 'sgn': 'Σύνδεση', 'sgu': 'Εγγραφή', 'rc.go': 'Roar Account', 'set.h': 'Ρυθμίσεις', 'set.acc': 'Λογαριασμός', 'set.plan': 'Πακέτο', 'rc.or': 'ή με email', 'rc.wait': 'Επίτρεψε το RoarTransfer στην άλλη καρτέλα', 'rc.waitP': 'Συνδέσου εκεί με τον Roar Account σου και πάτα Allow. Αυτή η σελίδα συνδέεται μόνη της.', 'rc.again': 'Άνοιξε ξανά τη σελίδα', 'rc.x': 'Άκυρο', 'mf.t': 'Επαλήθευση δύο βημάτων', 'mf.p': 'Γράψε τον 6ψήφιο κωδικό από την εφαρμογή επαλήθευσης.', 'mf.go': 'Επαλήθευση', 'rep': 'Αναφορά κατάχρησης', 'of.line': 'Χωρίς λογαριασμό · ως 1 GB', 'of.go': 'Αποστολή', 'more': 'Σχετικά με εμάς',
    'tb.send': 'Αποστολή', 'tb.mine': 'Τα αρχεία μου', 'fm.tr': 'Αποστολές', 'tb.admin': 'Διαχείριση', 'tb.set': 'Ρυθμίσεις',
    'gr.exp': 'Αυτή η αποστολή έληξε', 'gr.t': 'Μία τελευταία<br><em>λήψη</em>', 'gr.p': 'Κάνε δωρεάν εγγραφή και μπορείς να το κατεβάσεις ακόμα, μία τελευταία φορά.', 'gr.up': 'Δωρεάν εγγραφή', 'gr.in': 'Σύνδεση', 'gr.last': 'Το link έληξε: αυτή είναι η τελευταία σου λήψη για κάθε αρχείο.',
    'mn.title': 'Οι <b>αποστολές</b> μου.', 'mn.sub': 'Ό,τι έστειλες, από εδώ, το RoarMail και τις συνομιλίες σου. Τα links ισχύουν 1 με 7 μέρες, ως 30 με Pro.',
    'f.all': 'Όλα', 'f.on': 'Ενεργά', 'f.off': 'Έληξαν',
    'ad.title': 'Όλες οι <b>αποστολές</b>.', 'ad.sub': 'Μόνο εσύ το βλέπεις: ποιος έστειλε τι, πόσο μεγάλο, πότε, πόσες φορές κατέβηκε. Ποτέ τι λένε τα αρχεία.',
    'ad.days': 'Ανά μέρα', 'ad.kinds': 'Είδη αρχείων', 'ad.top': 'Ποιοι στέλνουν τα περισσότερα', 'ad.acc': 'Λογαριασμοί', 'ad.tx': 'Αποστολές', 'ad.ov': 'Επισκόπηση', 'va.free': 'Δες το σαν Free χρήστης', 'va.pro': 'Δες το σαν Pro χρήστης', 'va.back': 'Πίσω στο Admin', 'em.h': 'Email', 'em.dl': 'Όταν κάποιος κατεβάζει ό,τι έστειλα', 'em.got': 'Όταν κάποιος μου στέλνει αρχεία στη σελίδα μου', 'em.note': 'Τα email εγγραφής και κωδικού έρχονται πάντα.', 'mt.sent': 'Στάλθηκαν', 'mt.got': 'Ήρθαν', 'mt.pro': 'Pro', 'ad.web': 'Ιστότοπος', 'wb.d7': '7 μέρες', 'wb.d30': '30 μέρες', 'wb.d90': '90 μέρες', 'wb.all': 'Από την αρχή', 'wb.days': 'Επισκέπτες ανά μέρα', 'wb.co': 'Χώρες', 'wb.ref': 'Από πού ήρθαν', 'wb.pg': 'Σελίδες', 'wb.dev': 'Συσκευές', 'wb.lang': 'Γλώσσες', 'ad.pro': 'Pro', 'pr.m1': '1 μήνας', 'pr.y1': '1 χρόνος', 'pr.ever': 'Lifetime', 'pr.make': 'Κάνε Pro', 'ad.bg': 'Φόντα', 'ad.store': 'Χώρος', 'ad.all': 'Όλες οι αποστολές', 'ad.more': 'Περισσότερα'
  }
  var W = {
    en: {
      linkFail: 'The files went up, but the link could not be finished, so nothing was shared. Please send them again.',
      payFail: 'The link was made but could not be locked. Open it in My transfers and turn on Locked until paid.', goMail: 'Send', goLink: 'Get the link', moreS: 'Title, message, password', mTitle: 'title', mMsg: 'message', mPw: 'password', mPay: 'locked until paid', mPc: 'pCloud',
      more: 'Add more', more2: 'or drop them here', of: function (g) { return 'of ' + g + ' GB' }, ofLeft: function (g) { return 'of the ' + g + ' GB you have left' }, file: 'file', files: 'files', over: function (g) { return 'Over ' + g + ' GB' }, tooBig: function (g) { return 'over ' + g + ' GB' },
      to: 'Send to: emails, separated by commas', title: 'Title (optional)', msg: 'Your message (optional)', pw: 'Password (optional)',
      noTo: 'Add at least one email to send to.', badTo: function (e) { return 'This does not look like an email: ' + e },
      mailed: function (n) { return n === 1 ? 'Sent by email to 1 person.' : 'Sent by email to ' + n + ' people.' }, unmailed: 'Some emails could not be sent:',
      gFrom: function (n) { return n + '\nsent you' }, gLocked: 'This transfer has a password', gPw: 'Password', gOpen: 'Open', gWrong: 'Wrong password, try again.', gSlow: 'Too many wrong tries. Wait 15 minutes and try again.', gLeft: function (n) { return n === 1 ? '1 download left' : n + ' downloads left' }, gUsed: 'Download limit reached', gUsedN: 'This file has been downloaded as many times as it can be. Ask for it to be sent again.',
      etaLeft: 'left', etaWait: 'Working out the time left…', etaS: function (n) { return n + ' sec' }, etaM: function (m, s) { return m + ' min' + (s ? ' ' + s + ' sec' : '') }, etaH: function (h, m) { return h + ' h' + (m ? ' ' + m + ' min' : '') },
      until: 'until', sent: 'uploaded', sentOne: 'Uploaded!', sentMany: function (n) { return n + ' files uploaded!' }, none: 'Nothing was uploaded',
      lmOpen: 'Open link',
      left: 'Anyone with the link can download until', copy: 'Copy link', copied: 'Copied', allCopied: 'All links copied', cant: 'Could not copy',
      bad: 'Wrong email or password.', offline: 'Could not reach RoarTransfer. Check the connection and try again.',
      inSub: 'Sign in to send up to 5 GB, by link or email.', upSub: 'Make a free account to send files up to 5 GB.', inBuy: 'The payment opens right after. No account yet? Press Sign up below.', upBuy: 'Make your account, and the payment opens right after.',
      inGo: 'Sign in', upGo: 'Create account', inQ: 'No account yet?', upQ: 'Already have an account?', inSw: 'Sign up', upSw: 'Sign in',
      upMail: 'Almost there: open the email we just sent you and press Confirm my account. It brings you back here, signed in.', upShort: 'The password needs at least 6 characters.', upTaken: 'There is already an account with this email. Sign in instead.',
      off: 'RoarTransfer is not open to this account yet.', stopped: 'Stopped.', leave: 'Files are still uploading.',
      mailSub: 'Files for you (RoarTransfer)', mailBody: 'Download them here, until', remove: 'Remove',
     
      gExpires: 'Expires', gGo: 'Download', gAll: 'Download all (.zip)', trialNoMail: 'Pro Trial is on, but the email could not be sent.', zPrep: function (p) { return 'Zipping… ' + p + '%' }, zGo: 'Downloading the zip…', zFail: 'Could not make the zip. Download the files one by one instead?', gOne: 'Download this file', gSubOne: 'Someone sent you a file with RoarTransfer.', gSubMany: function (n, t) { return 'Someone sent you ' + n + ' files with RoarTransfer · ' + t }, gGone: 'This transfer has expired', gGoneN: 'Files on RoarTransfer are deleted when their days are up. Ask for it to be sent again.',
      gBad: 'This link does not work', gBadN: 'Check that the whole link was copied.', gOff: 'Could not reach RoarTransfer', gOffN: 'Check the connection and try again.',
      find: 'Search by file or chat', findAdm: 'File, person, email or chat',
      tTransfers: 'transfers', tSent: 'sent in all', tActive: 'active now', tDownloads: 'downloads', tSenders: 'people sending',
      tStored: function (n) { return 'on the server now · ' + nf(n) + (n === 1 ? ' file' : ' files') }, tWeek: 'last 7 days', tBiggest: 'biggest file',
      chatLink: function (c, l) { return c + ' in chats · ' + l + ' by link' },
      opensN: function (n) { return nf(n) + (n === 1 ? ' open' : ' opens') }, dls: function (n) { return nf(n) + (n === 1 ? ' download' : ' downloads') },
      nTransfers: function (n) { return nf(n) + (n === 1 ? ' transfer' : ' transfers') },
      active: 'Active', expired: 'Expired', stoppedT: 'Deleted', deleted: 'Deleted in the chat',
      daysLeft: function (n) { return n + ' days left' }, hLeft: function (n) { return n + ' h left' }, minLeft: function (n) { return n + ' min left' },
      byLink: 'by link', group: 'a group', dm: 'a one-to-one chat',
      sel: 'Select', selN: function (n) { return n === 1 ? '1 selected' : n + ' selected' }, selAll: 'Select all', selNone: 'Clear', selX: 'Cancel', selDel: 'Delete',
      selAsk: function (n) { return 'Delete ' + (n === 1 ? 'this transfer' : 'these ' + n + ' transfers') + ' now? The files and their links are gone for good.' },
      stop: 'Delete', stopT: 'Delete the file and its link now',
      stopAsk: function (n) { return 'Delete "' + n + '" now? The file and its link are gone for good.' },
      noneYet: 'Nothing sent yet. What you send shows up here.', noneFound: 'Nothing matches.', noneAll: 'No transfers yet.',
      gNote: function (n) { return 'Up to 1 GB, for 24 hours' + (n == null ? '' : ' · ' + n + ' left today') + ' <a href="#" data-up class="gn-up">Sign up free</a>' },
      gOut: 'You used today\'s 3 free transfers. <a href="#" data-up>Sign up free</a> to keep sending, up to 5 GB.',
      limit: 'You used today\'s 3 free transfers. Sign up free to keep sending.',
      daily: 'A free account can send up to 15 GB a day. Go Pro for more, or send the rest tomorrow.',
      repAsk: 'Report this transfer: what is wrong with it? (optional)', repDone: 'Thanks, we will look at it.',
      only: 'Only', everyone: 'Everyone', guestN: 'Guest',
      stOf: 'of 10 GB free', stLeft: function (g) { return g + ' left' }, stOver: function (g) { return g + ' over the free 10 GB' }, stFiles: function (n) { return nf(n) + (n === 1 ? ' file' : ' files') }, stAcc: 'Accounts', stRoar: 'On RoarMe', stOther: 'Other', stOpen: function (n) { return nf(n) + ' unfinished ' + (n === 1 ? 'upload' : 'uploads') + ' (cleared in 7 days)' },
      stHint: function (c) { return 'Files delete themselves when their link ends, so this is about the last few days of uploads. Above 10 GB Cloudflare charges about $0.015 per GB a month: about $' + c + ' a month at today’s size.' },
      accSum: function (w7, sent, unc) { return nf(w7) + ' new this week · ' + nf(sent) + ' have sent · ' + nf(unc) + ' not confirmed yet' }, joined: 'Joined', unconfC: 'Not confirmed', lastSent: 'last sent', lastIn: 'last in', noAcc: 'No accounts yet.',
      rcOld: 'The request expired. Press Roar Account again.', rcBlocked: 'The browser blocked the new tab. Press Open the page again.', mfBad: 'That code is not right. Type the newest one from the app.', mfShort: 'Type the 6 digits.',
      wait: 'Too many tries. Wait a few minutes and try again.', badMail: 'This does not look like an email.', unconf: 'Confirm your email first: open the email we sent you.', forgotMail: 'Write your email above, then press Forgot password.', resetSent: 'If there is an account with this email, a link to choose a new password is on its way.', linkOld: 'This link has expired or was already used. Try again.', k_video: 'Video', k_image: 'Pictures', k_audio: 'Audio', k_other: 'Other'
    },
    el: {
      linkFail: 'Τα αρχεία ανέβηκαν, αλλά το link δεν ολοκληρώθηκε, οπότε δεν μοιράστηκε τίποτα. Στείλ’ τα ξανά.',
      payFail: 'Το link έγινε αλλά δεν κλειδώθηκε. Άνοιξέ το στις Αποστολές μου και άναψε το Κλειδωμένο ως την πληρωμή.', goMail: 'Αποστολή', goLink: 'Πάρε το link', moreS: 'Τίτλος, μήνυμα, κωδικός', mTitle: 'τίτλος', mMsg: 'μήνυμα', mPw: 'κωδικός', mPay: 'κλειδωμένο ως την πληρωμή', mPc: 'pCloud',
      more: 'Πρόσθεσε κι άλλα', more2: 'ή άφησέ τα εδώ', of: function (g) { return 'από ' + g + ' GB' }, ofLeft: function (g) { return 'από τα ' + g + ' GB που σου μένουν' }, file: 'αρχείο', files: 'αρχεία', over: function (g) { return 'Πάνω από ' + g + ' GB' }, tooBig: function (g) { return 'πάνω από ' + g + ' GB' },
      to: 'Προς: email, χωρισμένα με κόμμα', title: 'Τίτλος (προαιρετικό)', msg: 'Το μήνυμά σου (προαιρετικό)', pw: 'Κωδικός (προαιρετικό)',
      noTo: 'Γράψε τουλάχιστον ένα email παραλήπτη.', badTo: function (e) { return 'Αυτό δεν μοιάζει με email: ' + e },
      mailed: function (n) { return n === 1 ? 'Στάλθηκε με email σε 1 άτομο.' : 'Στάλθηκε με email σε ' + n + ' άτομα.' }, unmailed: 'Κάποια email δεν στάλθηκαν:',
      gFrom: function (n) { return n + '\nσου έστειλε' }, gLocked: 'Αυτή η αποστολή έχει κωδικό', gPw: 'Κωδικός', gOpen: 'Άνοιγμα', gWrong: 'Λάθος κωδικός, δοκίμασε ξανά.', gSlow: 'Πάρα πολλές λάθος προσπάθειες. Περίμενε 15 λεπτά και δοκίμασε ξανά.', gLeft: function (n) { return n === 1 ? 'απομένει 1 λήψη' : 'απομένουν ' + n + ' λήψεις' }, gUsed: 'Έφτασε το όριο λήψεων', gUsedN: 'Αυτό το αρχείο κατέβηκε όσες φορές επιτρέπεται. Ζήτα να σου το ξαναστείλουν.',
      etaLeft: 'ακόμα', etaWait: 'Υπολογίζω πόσο θέλει ακόμα…', etaS: function (n) { return n + ' δευτ.' }, etaM: function (m, s) { return m + (m === 1 ? ' λεπτό' : ' λεπτά') + (s ? ' ' + s + ' δευτ.' : '') }, etaH: function (h, m) { return h + ' ώρ.' + (m ? ' ' + m + ' λεπτά' : '') },
      until: 'ως', sent: 'ανέβηκαν', sentOne: 'Ανέβηκε!', sentMany: function (n) { return 'Ανέβηκαν ' + n + ' αρχεία!' }, none: 'Δεν ανέβηκε τίποτα',
      lmOpen: 'Άνοιγμα',
      left: 'Όποιος έχει τον σύνδεσμο μπορεί να κατεβάσει ως', copy: 'Αντιγραφή', copied: 'Αντιγράφηκε', allCopied: 'Αντιγράφηκαν όλοι', cant: 'Δεν αντιγράφηκε',
      bad: 'Λάθος email ή κωδικός.', offline: 'Δεν βρέθηκε το RoarTransfer. Έλεγξε τη σύνδεση και δοκίμασε ξανά.',
      inSub: 'Συνδέσου για να στέλνεις ως 5 GB, με link ή email.', upSub: 'Φτιάξε δωρεάν λογαριασμό για να στέλνεις αρχεία ως 5 GB.', inBuy: 'Η πληρωμή ανοίγει αμέσως μετά. Δεν έχεις λογαριασμό; Πάτα Εγγραφή πιο κάτω.', upBuy: 'Φτιάξε τον λογαριασμό σου και η πληρωμή ανοίγει αμέσως μετά.',
      inGo: 'Σύνδεση', upGo: 'Δημιουργία λογαριασμού', inQ: 'Δεν έχεις λογαριασμό;', upQ: 'Έχεις ήδη λογαριασμό;', inSw: 'Εγγραφή', upSw: 'Σύνδεση',
      upMail: 'Σχεδόν έτοιμο: άνοιξε το email που σου στείλαμε και πάτα Confirm my account. Σε φέρνει πίσω εδώ, συνδεδεμένο.', upShort: 'Ο κωδικός θέλει τουλάχιστον 6 χαρακτήρες.', upTaken: 'Υπάρχει ήδη λογαριασμός με αυτό το email. Συνδέσου.',
      off: 'Το RoarTransfer δεν είναι ακόμα ανοιχτό σε αυτόν τον λογαριασμό.', stopped: 'Διακόπηκε.', leave: 'Τα αρχεία ανεβαίνουν ακόμα.',
      mailSub: 'Αρχεία για σένα (RoarTransfer)', mailBody: 'Κατέβασέ τα εδώ, ως', remove: 'Αφαίρεση',
     
      gExpires: 'Λήγει', gGo: 'Λήψη', gAll: 'Λήψη όλων (.zip)', trialNoMail: 'Το Pro Trial μπήκε, αλλά το email δεν στάλθηκε.', zPrep: function (p) { return 'Φτιάχνεται το zip… ' + p + '%' }, zGo: 'Κατεβαίνει το zip…', zFail: 'Δεν έγινε το zip. Να κατέβουν τα αρχεία ένα ένα;', gOne: 'Λήψη αυτού του αρχείου', gSubOne: 'Κάποιος σου έστειλε ένα αρχείο με το RoarTransfer.', gSubMany: function (n, t) { return 'Κάποιος σου έστειλε ' + n + ' αρχεία με το RoarTransfer · ' + t }, gGone: 'Αυτή η αποστολή έληξε', gGoneN: 'Τα αρχεία στο RoarTransfer σβήνονται όταν περάσουν οι μέρες τους. Ζήτα να σου το ξαναστείλουν.',
      gBad: 'Αυτός ο σύνδεσμος δεν δουλεύει', gBadN: 'Έλεγξε ότι αντιγράφηκε ολόκληρος ο σύνδεσμος.', gOff: 'Δεν βρέθηκε το RoarTransfer', gOffN: 'Έλεγξε τη σύνδεση και δοκίμασε ξανά.',
      find: 'Αναζήτηση σε αρχεία ή συνομιλίες', findAdm: 'Αρχείο, άτομο, email ή συνομιλία',
      tTransfers: 'αποστολές', tSent: 'στάλθηκαν συνολικά', tActive: 'ενεργές τώρα', tDownloads: 'λήψεις', tSenders: 'άτομα που στέλνουν',
      tStored: function (n) { return 'στον server τώρα · ' + nf(n) + (n === 1 ? ' αρχείο' : ' αρχεία') }, tWeek: 'τελευταίες 7 μέρες', tBiggest: 'το μεγαλύτερο αρχείο',
      chatLink: function (c, l) { return c + ' σε συνομιλίες · ' + l + ' με σύνδεσμο' },
      opensN: function (n) { return nf(n) + (n === 1 ? ' άνοιγμα' : ' ανοίγματα') }, dls: function (n) { return nf(n) + (n === 1 ? ' λήψη' : ' λήψεις') },
      nTransfers: function (n) { return nf(n) + (n === 1 ? ' αποστολή' : ' αποστολές') },
      active: 'Ενεργό', expired: 'Έληξε', stoppedT: 'Διαγράφηκε', deleted: 'Σβήστηκε στη συνομιλία',
      daysLeft: function (n) { return 'μένουν ' + n + ' μέρες' }, hLeft: function (n) { return 'μένουν ' + n + ' ώρες' }, minLeft: function (n) { return 'μένουν ' + n + ' λεπτά' },
      byLink: 'με σύνδεσμο', group: 'μια ομάδα', dm: 'μια προσωπική συνομιλία',
      sel: 'Επιλογή', selN: function (n) { return n === 1 ? '1 επιλεγμένο' : n + ' επιλεγμένα' }, selAll: 'Όλα', selNone: 'Κανένα', selX: 'Άκυρο', selDel: 'Διαγραφή',
      selAsk: function (n) { return 'Να σβηστ' + (n === 1 ? 'εί αυτή η αποστολή' : 'ούν αυτές οι ' + n + ' αποστολές') + ' τώρα; Τα αρχεία και τα links τους χάνονται οριστικά.' },
      stop: 'Διαγραφή', stopT: 'Σβήσε τώρα το αρχείο και τον σύνδεσμό του',
      stopAsk: function (n) { return 'Να σβηστεί το "' + n + '" τώρα; Το αρχείο και ο σύνδεσμός του χάνονται οριστικά.' },
      noneYet: 'Δεν έχεις στείλει τίποτα ακόμα. Ό,τι στέλνεις εμφανίζεται εδώ.', noneFound: 'Δεν βρέθηκε τίποτα.', noneAll: 'Καμία αποστολή ακόμα.',
      gNote: function (n) { return 'Ως 1 GB, για 24 ώρες' + (n == null ? '' : ' · ' + n + ' ακόμα σήμερα') + ' <a href="#" data-up class="gn-up">Δωρεάν εγγραφή</a>' },
      gOut: 'Χρησιμοποίησες τις 3 δωρεάν αποστολές της ημέρας. <a href="#" data-up>Κάνε δωρεάν εγγραφή</a> για να συνεχίσεις, ως 5 GB.',
      limit: 'Χρησιμοποίησες τις 3 δωρεάν αποστολές της ημέρας. Κάνε δωρεάν εγγραφή για να συνεχίσεις.',
      daily: 'Με δωρεάν λογαριασμό στέλνεις ως 15 GB τη μέρα. Γίνε Pro για περισσότερα ή στείλε τα υπόλοιπα αύριο.',
      repAsk: 'Αναφορά αυτής της αποστολής: τι πρόβλημα έχει; (προαιρετικό)', repDone: 'Ευχαριστούμε, θα το δούμε.',
      only: 'Μόνο', everyone: 'Όλοι', guestN: 'Επισκέπτης',
      stOf: 'από τα 10 GB δωρεάν', stLeft: function (g) { return 'μένουν ' + g }, stOver: function (g) { return g + ' πάνω από τα δωρεάν 10 GB' }, stFiles: function (n) { return nf(n) + (n === 1 ? ' αρχείο' : ' αρχεία') }, stAcc: 'Λογαριασμοί', stRoar: 'Στο RoarMe', stOther: 'Άλλα', stOpen: function (n) { return nf(n) + ' ημιτελή ανεβάσματα (σβήνονται σε 7 μέρες)' },
      stHint: function (c) { return 'Τα αρχεία σβήνονται μόνα τους όταν λήξει το link τους, οπότε αυτό είναι περίπου τα ανεβάσματα των τελευταίων ημερών. Πάνω από 10 GB το Cloudflare χρεώνει περίπου $0.015 το GB τον μήνα: περίπου $' + c + ' τον μήνα με το σημερινό μέγεθος.' },
      accSum: function (w7, sent, unc) { return nf(w7) + ' νέοι αυτή την εβδομάδα · ' + nf(sent) + ' έχουν στείλει · ' + nf(unc) + ' δεν επιβεβαίωσαν ακόμα' }, joined: 'Εγγραφή', unconfC: 'Χωρίς επιβεβαίωση', lastSent: 'τελευταία αποστολή', lastIn: 'τελευταία σύνδεση', noAcc: 'Κανένας λογαριασμός ακόμα.',
      rcOld: 'Το αίτημα έληξε. Πάτα ξανά Roar Account.', rcBlocked: 'Ο browser μπλόκαρε τη νέα καρτέλα. Πάτα Άνοιξε ξανά τη σελίδα.', mfBad: 'Ο κωδικός δεν είναι σωστός. Γράψε τον πιο πρόσφατο από την εφαρμογή.', mfShort: 'Γράψε τα 6 ψηφία.',
      wait: 'Πολλές προσπάθειες. Περίμενε λίγα λεπτά και δοκίμασε ξανά.', badMail: 'Αυτό δεν μοιάζει με email.', unconf: 'Επιβεβαίωσε πρώτα το email σου: άνοιξε το email που σου στείλαμε.', forgotMail: 'Γράψε το email σου πάνω και πάτα Ξέχασα κωδικό.', resetSent: 'Αν υπάρχει λογαριασμός με αυτό το email, έρχεται σύνδεσμος για νέο κωδικό.', linkOld: 'Ο σύνδεσμος έληξε ή χρησιμοποιήθηκε ήδη. Δοκίμασε ξανά.', k_video: 'Βίντεο', k_image: 'Εικόνες', k_audio: 'Ήχος', k_other: 'Άλλα'
    }
  }
  var lang = 'en'
  // every count with its thousands mark (9,876), in the page's language
  function nf(n) { return Number(n || 0).toLocaleString(lang === 'el' ? 'el-GR' : 'en-GB') }
  var w = function (k) { return W[lang][k] }
  var $ = function (id) { return document.getElementById(id) }
  // our own question window in place of the browser's confirm (Alex, 6 Dec: "in our own look and feel"): the menus'
  // glass, the question, Cancel and the answer as pills (red for what deletes); Enter answers, Escape or a tap outside
  // cancels. Resolves true or false.
  function rtAsk(msg, label) {
    msg = String(msg || '')
    var red = /^(delete|empty|stop|remove|take|διαγρα|άδεια)/i.test(msg)
    label = label || (/^delete/i.test(msg) ? 'Delete' : /^empty/i.test(msg) ? 'Empty' : /^stop/i.test(msg) ? 'Stop' : 'OK')
    return new Promise(function (done) {
      var bg = document.createElement('div'); bg.className = 'rt-ask'
      bg.innerHTML = '<div class="rt-ask-card" role="alertdialog" aria-modal="true"><p></p><div class="rt-ask-row"><button type="button" class="pill sm" data-a="0">Cancel</button><button type="button" class="pill sm main' + (red ? ' red' : '') + '" data-a="1"></button></div></div>'
      bg.querySelector('p').textContent = msg; bg.querySelector('[data-a="1"]').textContent = label
      var end = function (v) { document.removeEventListener('keydown', key, true); bg.classList.add('out'); setTimeout(function () { bg.remove() }, 200); done(v) }
      var key = function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(false) } else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); end(!(document.activeElement && document.activeElement.dataset.a === '0')) } }
      bg.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (b) end(b.dataset.a === '1'); else if (e.target === bg) end(false) })
      document.addEventListener('keydown', key, true)
      document.body.appendChild(bg)
      setTimeout(function () { var b = bg.querySelector('[data-a="1"]'); if (b) b.focus() }, 30)
    })
  }
  // a list written again with the very same content is left alone, so its rows, pictures and entrance do not flash each time an answer comes (Alex, 2 Dec: "the frames and buttons flicker as it loads")
  var H = function (id) { var e = $(id); return { set innerHTML(v) { if (e.__h === v && e.firstChild && e.firstChild === e.__n) return; e.innerHTML = v; e.__h = v; e.__n = e.firstChild } } }

  // the language: the one picked here before, else the browser's
  var nodes = [].slice.call(document.querySelectorAll('[data-t]'))
  var EN = {}
  nodes.forEach(function (n) { EN[n.dataset.t] = n.hasAttribute('data-html') ? n.innerHTML : n.textContent })
  function setLang(l) {
    if (!window.RT_GREEK) l = 'en' // Greek is off for now (Alex, 6 Dec: "we do the Greek later"); nothing of it is deleted
    lang = l === 'el' ? 'el' : 'en'
    var d = lang === 'el' ? EL : EN
    nodes.forEach(function (n) { var v = d[n.dataset.t]; if (v == null) v = EN[n.dataset.t]; if (n.hasAttribute('data-html')) n.innerHTML = v; else n.textContent = v })
    document.documentElement.lang = lang
    document.querySelectorAll('a.more:not(.studio)').forEach(function (a) { a.href = lang === 'el' ? 'el/' : 'about/' })
    document.querySelectorAll('.lang button').forEach(function (b) { b.classList.toggle('on', b.dataset.lang === lang) })
    try { localStorage.setItem('roartransfer.lang', lang) } catch (e) {}
    paint()
    paintPro(); paintAdmPro(); paintAs()
    if (typeof web !== 'undefined' && web) { paintWebTab(); paintWeb() }
  }
  document.querySelectorAll('.lang button').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.lang) }) })

  var day = function (ms) { return new Date(ms).toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) }
  var hour = function (ms) { return new Date(ms).toLocaleTimeString(lang === 'el' ? 'el-GR' : 'en-GB', { hour: '2-digit', minute: '2-digit' }) }
  var size = function (n) { return n >= 1e12 ? (n / 1e12).toFixed(n >= 1e13 ? 1 : 2) + ' TB' : n > 1e9 ? (n / 1e9).toFixed(1) + ' GB' : n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round((n || 0) / 1e3)) + ' KB' }
  var icon = function (t) { return t === 'bundle' ? 'i-box' : /^video\//.test(t) ? 'i-play' : /^image\//.test(t) ? 'i-img' : 'i-file' }
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }

  // opened from the Roar Account's home (oneIn, further down): out of the address at once, before anything reads or keeps it
  var oneHash = /^#roar-(in|none|ticket=([a-f0-9]{32})\.([a-f0-9]{64}))$/.exec(location.hash)
  if (oneHash) try { history.replaceState(null, '', location.pathname + location.search) } catch (e) {}

  // the same saved sign-in as RoarMe on this site (src/lib.js storageKey)
  var sb = window.supabase.createClient(URL_, KEY, { auth: { storageKey: 'roarme-auth-2', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  var user = null

  var views = ['v-wait', 'v-get', 'v-in', 'v-pw', 'v-drop', 'v-pick', 'v-up', 'v-done', 'v-mine', 'v-admin', 'v-brand']
  // a download link (?t=…) shows only the file, signed in or not
  // roartransfer.com/<token> (Alex, 21 Oct: links as short as they can be; 404.html brings it here as ?t=) or ?t=<token>
  var getToken = new URLSearchParams(location.search).get('t') || (location.pathname.match(/^\/([A-Za-z0-9]{6,32})\/?$/) || [])[1] || ''
  var getting = /^[A-Za-z0-9]{6,32}$/.test(getToken)
  // a Pro's Receive-files page (Alex, 23 Oct): roartransfer.com/u/<name> (404.html brings it here as ?u=<name>)
  var dropSlug = getting ? '' : (new URLSearchParams(location.search).get('u') || (location.pathname.match(/^\/u\/([A-Za-z0-9-]{3,30})\/?$/) || [])[1] || '').toLowerCase()
  var dropping = /^[a-z0-9-]{3,30}$/.test(dropSlug)
  // a sign-in kept on this device is about to be read (not on a link's or a Receive page): the page starts as signed in
  var hope = false
  try { hope = !getting && !dropping && !!localStorage.getItem('roarme-auth-2') } catch (e) {}
  if (dropping && location.hostname === 'roartransfer.com' && location.search) try { history.replaceState(null, '', '/u/' + dropSlug + location.hash) } catch (e) {}
  // a download page is private: never in search results (Alex, 22 Oct: SEO for the rest of the site)
  if (getting) { var rb = document.querySelector('meta[name="robots"]'); if (rb) rb.content = 'noindex, nofollow' }
  // and the address bar shows the short one again
  if (getting && location.hostname === 'roartransfer.com' && location.search) try { history.replaceState(null, '', '/' + getToken + location.hash) } catch (e) {}
  var view = 'v-wait'
  // the Send tab remembers where it is (pick, sending, done), so an upload goes on while My transfers is open
  var SEND = { 'v-pick': 1, 'v-up': 1, 'v-done': 1 }
  var tab = 'send', sendView = 'v-pick', isAdmin = false
  // View as (Alex, 26 Oct): the admin sees the site as a Free or a Pro user would, in this tab until Back to Admin;
  // uploads made as Free are real Free ones (roartransfer-r2 takes `as: 'free'` only to lower, never to raise)
  var viewAs = ''
  try { viewAs = sessionStorage.getItem('rt-as') || '' } catch (e) {}
  if (viewAs !== 'free' && viewAs !== 'pro') viewAs = ''
  function show(v) {
    if (SEND[v]) { sendView = v; if (tab !== 'send') return }
    view = v
    views.forEach(function (id) { $(id).hidden = id !== v })
    var u = user || (hope && v === 'v-wait') // a saved sign-in being read: its bar is already there, so nothing jumps when it is
    $('who').hidden = !u || v === 'v-in' || v === 'v-pw' || dropping
    $('signin').hidden = !!user || v === 'v-in' || v === 'v-wait' || v === 'v-get' || dropping // a download page: only the logo, Studio and the language (Alex, 10 Nov)
    $('v-fast').hidden = v !== 'v-in'
    upSee()
    $('tabs').hidden = !u || v === 'v-in' || (v === 'v-wait' && !hope) || v === 'v-pw' || dropping
    document.querySelectorAll('#tabs [data-go]').forEach(function (b) { b.classList.toggle('on', b.dataset.go === tab || (tab === 'drive' && b.dataset.go === 'mine')) }); $('tab-set').classList.toggle('on', tab === 'brand')
    tabSee(); tabLens()
  }
  // which tabs this account had last time (Pro's, Admin), kept on the device so the bar is whole from the first frame
  function navKeep() {
    if (!user) return
    // what Pro gives is written only once Pro is known: written earlier it said "no Pro" and the next visit opened without the PRO mark and the Pro tabs, which then popped in (Alex, 2 Dec: "it kicks")
    try {
      var was = {}; try { was = JSON.parse(localStorage.getItem('rt-nav') || '{}') || {} } catch (e) {}
      var k = proKnown
      localStorage.setItem('rt-nav', JSON.stringify({ d: k ? !$('tab-drive').hidden : !!was.d, b: k ? !$('tab-brand').hidden : !!was.b, s: k ? !$('tab-studio').hidden : !!was.s, a: !$('tab-admin').hidden, p: k ? !$('who-pro').hidden : !!was.p }))
    } catch (e) {}
  }
  // the chosen tab's glass slides from the old tab to the new one
  function tabLens() {
    var bar = $('tabs'), on = bar.querySelector('.on')
    if (!on || bar.hidden) { bar.classList.remove('lensed'); return }
    bar.style.setProperty('--lx', on.offsetLeft + 'px'); bar.style.setProperty('--lw', on.offsetWidth + 'px')
    if (!bar.classList.contains('lensed')) requestAnimationFrame(function () { bar.classList.add('lensed') })
  }
  window.addEventListener('resize', function () { try { tabLens() } catch (e) {} })
  // the chosen tab is always whole in sight in the bar (a phone's bar slides sideways once Admin is in it)
  function tabSee() {
    var bar = $('tabs'), on = bar.querySelector('.on'); if (!on || bar.hidden || bar.scrollWidth <= bar.clientWidth + 1) return
    var br = bar.getBoundingClientRect(), r = on.getBoundingClientRect()
    try { bar.scrollTo({ left: bar.scrollLeft + r.left - br.left - (br.width - r.width) / 2, behavior: 'smooth' }) } catch (e) {}
  }

  // ---- sign in ----
  var signUp = false
  // they pressed Get Pro on the pricing page signed out: the sign-in says so, and then sends them back to the checkout.
  // Kept for an hour on this browser, since a new account is confirmed from its email, in another tab
  function buying() { try { var b = JSON.parse(localStorage.getItem('rt-buy') || 'null'); return !!b && Date.now() - b.at < 36e5 } catch (e) { return false } }
  function paintIn() {
    var toBuy = buying()
    $('in-h').hidden = toBuy; $('in-hb').hidden = !toBuy
    $('in-sub').textContent = w(toBuy ? (signUp ? 'upBuy' : 'inBuy') : signUp ? 'upSub' : 'inSub')
    $('in-go-t').textContent = w(signUp ? 'upGo' : 'inGo')
    $('in-q').textContent = w(signUp ? 'upQ' : 'inQ')
    $('in-switch').textContent = w(signUp ? 'upSw' : 'inSw')
    $('pw').autocomplete = signUp ? 'new-password' : 'current-password'
    $('nm-f').hidden = !signUp; $('in-forgot-p').hidden = signUp
    // the fields say what they are inside (no labels above them)
    ;['nm', 'em', 'pw'].forEach(function (id) { var l = document.querySelector('label[for="' + id + '"]'); if (l) $(id).placeholder = l.textContent })
  }
  $('in-switch').addEventListener('click', function (e) { e.preventDefault(); signUp = !signUp; $('in-err').hidden = true; $('in-ok').hidden = true; paintIn() })
  $('v-in').addEventListener('submit', function (e) {
    e.preventDefault()
    if (!$('mfa').hidden) { mfaVerify(); return }
    if ($('v-in').classList.contains('rc-on')) return
    var err = $('in-err'); err.hidden = true; $('in-ok').hidden = true
    var email = $('em').value.trim(), pass = $('pw').value
    if (signUp && pass.length < 6) { err.textContent = w('upShort'); err.hidden = false; return }
    $('in-go').disabled = true
    var done = function (r) {
      $('in-go').disabled = false
      if (r.error) {
        var m = r.error.message || ''
        err.textContent = /already|registered|exists/i.test(m) ? w('upTaken') : /not confirmed/i.test(m) ? w('unconf') : /invalid/i.test(m) ? w('bad') : /fetch|network/i.test(m) ? w('offline') : m
        err.hidden = false; return
      }
      // a new account that has to be confirmed by email first
      if (signUp && !(r.data && r.data.session)) { $('in-ok').textContent = w('upMail'); $('in-ok').hidden = false; signUp = false; paintIn() }
    }
    // a new account goes through RoarTransfer's own function: its email, its look, its link back here (?confirm=)
    var call = signUp
      ? authFn({ action: 'signup', email: email, password: pass, name: $('nm').value }).then(function (d) {
          return d.ok ? { data: { session: null } } : { error: { message: d.error === 'taken' ? 'already' : d.error === 'wait' ? w('wait') : d.error === 'email' ? w('badMail') : d.error || '' } }
        })
      : (gate = true, gated = false, sb.auth.signInWithPassword({ email: email, password: pass }).then(function (r) { if (r.error) ungate(); else afterIn(); return r }))
    call.then(done).catch(function () { ungate(); $('in-go').disabled = false; err.textContent = w('offline'); err.hidden = false })
  })

  // ---- Sign in with Roar Account (Alex, 3 Nov 2026: one sign-in for every Roar app) ----
  // roar-connect (RoarMe's project, verify_jwt off): start gives a code and a secret, the account page on themadlions.com
  // allows it in another tab, poll hands back a one-time token_hash, verifyOtp turns it into this page's own session
  var RC = URL_ + '/functions/v1/roar-connect', rc = null
  function rcCall(body) {
    return fetch(RC, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { error: 'Error ' + r.status } }) })
  }
  // Apple or Google: to their page and back to this very page; supabase-js reads the answer from the address
  // (detectSessionInUrl) and the usual onAuth takes over. An ended link keeps its ?t= so the person lands back on it.
  document.querySelectorAll('#sso [data-sso]').forEach(function (b) {
    b.addEventListener('click', function () {
      var all = document.querySelectorAll('#sso [data-sso]'), err = $('in-err')
      err.hidden = true; all.forEach(function (x) { x.disabled = true })
      var fail = function (m) { all.forEach(function (x) { x.disabled = false }); err.textContent = /fetch|network/i.test(m || '') || !m ? w('offline') : m; err.hidden = false }
      sb.auth.signInWithOAuth({ provider: b.getAttribute('data-sso'), options: { redirectTo: location.origin + location.pathname + location.search } })
        .then(function (r) { if (r.error) fail(r.error.message) }).catch(function () { fail('') })
    })
  })
  // came back with a refusal (the person pressed Cancel there, or the address is not allowed): say so, and clean the address
  ;(function () {
    var q = (location.hash || '').replace(/^#/, '') + '&' + (location.search || '').replace(/^\?/, '')
    var m = /(?:^|&)error_description=([^&]*)/.exec(q); if (!m) return
    var t = ''; try { t = decodeURIComponent(m[1].replace(/\+/g, ' ')) } catch (x) {}
    try { history.replaceState(null, '', location.pathname) } catch (x) {}
    if (/denied|cancel/i.test(t)) return
    setTimeout(function () { var e = $('in-err'); if (e && t) { e.textContent = t; e.hidden = false } }, 600)
  })()
  function rcMode(on, which) {
    $('v-in').classList.toggle('rc-on', !!on)
    $('v-in').noValidate = !!on // the hidden email fields must not stop the code's Verify
    $('rc-wait').hidden = !(on && which === 'wait')
    $('mfa').hidden = !(on && which === 'mfa')
  }
  // the sign-in that came back: a session when the 6-digit code was already typed at the account (2 Jan 2027: once, not once in
  // every app), otherwise a one-time token
  function rcTake(k) { return k.session ? sb.auth.setSession(k.session) : sb.auth.verifyOtp({ type: 'magiclink', token_hash: k.token_hash }) }
  function rcStop() { if (rc) { clearTimeout(rc.timer); rc.stopped = true } rc = null }
  function rcFail(msg) { rcStop(); rcMode(false); $('rc-go').disabled = false; var e = $('in-err'); e.textContent = msg; e.hidden = false }
  $('rc-go').addEventListener('click', function () {
    if (rc) return
    $('in-err').hidden = true; $('in-ok').hidden = true; $('rc-err').hidden = true
    // the tab opens now, from the click, so the browser does not block it; it gets its address when the code is back
    var tw = null
    try { tw = window.open('', '_blank') } catch (e) {}
    $('rc-go').disabled = true
    var me = rc = { stopped: false, timer: 0 }
    rcCall({ do: 'start', app: 'roartransfer' }).then(function (d) {
      if (me.stopped) { if (tw) tw.close(); return }
      if (!d || !d.code || !d.secret || !d.url) { if (tw) tw.close(); rcFail(d && d.error ? String(d.error) : w('offline')); return }
      me.code = d.code; me.secret = d.secret; me.url = d.url; me.until = Date.now() + (d.expires_in || 600) * 1000
      if (tw) { try { tw.location.href = d.url } catch (e) { tw = null } }
      $('rc-code').textContent = d.code
      if (!tw) { $('rc-err').textContent = w('rcBlocked'); $('rc-err').hidden = false }
      rcMode(true, 'wait')
      me.timer = setTimeout(poll, 2000)
    }).catch(function () { if (tw) tw.close(); if (!me.stopped) rcFail(w('offline')) })
    function poll() {
      if (me.stopped) return
      if (Date.now() > me.until) { rcFail(w('rcOld')); return }
      rcCall({ do: 'poll', code: me.code, secret: me.secret, session: true }).then(function (d) {
        if (me.stopped) return
        if (d && (d.session || d.token_hash)) {
          rcStop()
          gate = true; gated = false
          rcTake(d).then(function (r) {
            if (r.error) { ungate(); rcFail(r.error.message || w('rcOld')); return }
            $('rc-go').disabled = false; rcMode(false); afterIn()
          }).catch(function () { ungate(); rcFail(w('offline')) })
          return
        }
        if (d && d.expired) { rcFail(w('rcOld')); return }
        me.timer = setTimeout(poll, 2000)
      }).catch(function () { if (!me.stopped) me.timer = setTimeout(poll, 2000) })
    }
  })
  $('rc-again').addEventListener('click', function () {
    if (!rc || !rc.url) return
    var t = null
    try { t = window.open(rc.url, '_blank') } catch (e) {}
    $('rc-err').hidden = !!t
  })
  $('rc-x').addEventListener('click', function () {
    var c = rc; rcStop(); rcMode(false); $('rc-go').disabled = false
    if (c && c.code) rcCall({ do: 'deny', code: c.code }).catch(function () {})
  })
  // signed in (aal1): an account with a verified authenticator still needs its 6-digit code before the page goes on
  function afterIn() {
    sb.auth.mfa.getAuthenticatorAssuranceLevel().then(function (a) {
      var l = a && a.data
      if (l && l.nextLevel === 'aal2' && l.currentLevel !== 'aal2') {
        if (view !== 'v-in') show('v-in') // come from the Roar Account's home: the page was still loading
        $('mfa-c').value = ''; $('mfa-err').hidden = true; $('in-err').hidden = true; rcMode(true, 'mfa'); $('mfa-c').focus()
      } else ungate()
    }).catch(function () { ungate() })
  }
  function ungate() {
    if (!gate) return
    gate = false
    if (gated) { gated = false; sb.auth.getSession().then(function (r) { onAuth('SIGNED_IN', r.data.session); if (resetting) { show('v-pw'); $('npw').focus() } }) }
  }
  async function mfaVerify() {
    var c = $('mfa-c').value.replace(/\D/g, ''), e = $('mfa-err'); e.hidden = true
    if (c.length !== 6) { e.textContent = w('mfShort'); e.hidden = false; return }
    $('mfa-go').disabled = true
    try {
      var f = await sb.auth.mfa.listFactors()
      var t = ((f.data && f.data.totp) || []).filter(function (x) { return x.status === 'verified' })[0]
      if (!t) { rcMode(false); ungate(); return }
      var r = await sb.auth.mfa.challengeAndVerify({ factorId: t.id, code: c })
      if (r.error) { e.textContent = /invalid|expired|code/i.test(r.error.message || '') ? w('mfBad') : r.error.message; e.hidden = false; $('mfa-c').select(); return }
      rcMode(false); ungate()
    } catch (x) { e.textContent = w('offline'); e.hidden = false } finally { $('mfa-go').disabled = false }
  }
  $('mfa-x').addEventListener('click', function () { rcMode(false); gate = false; gated = false; resetting = false; $('pw').value = ''; sb.auth.signOut({ scope: 'local' }) })
  function authFn(body) {
    return fetch(URL_ + '/functions/v1/roartransfer-auth', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { error: 'Error ' + r.status } }) })
  }
  $('in-forgot').addEventListener('click', function (e) {
    e.preventDefault()
    var err = $('in-err'), email = $('em').value.trim(); err.hidden = true; $('in-ok').hidden = true
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) { err.textContent = w('forgotMail'); err.hidden = false; $('em').focus(); return }
    authFn({ action: 'reset', email: email }).then(function (d) {
      if (d.ok) { $('in-ok').textContent = w('resetSent'); $('in-ok').hidden = false } else { err.textContent = d.error === 'wait' ? w('wait') : w('offline'); err.hidden = false }
    }).catch(function () { err.textContent = w('offline'); err.hidden = false })
  })
  // the links in RoarTransfer's own emails: ?confirm= signs in the new account, ?reset= asks for a new password
  var qs = new URLSearchParams(location.search), confirmT = qs.get('confirm'), resetT = qs.get('reset')
  if (confirmT || resetT) try { history.replaceState(null, '', location.pathname) } catch (e) {}
  if (confirmT) sb.auth.verifyOtp({ token_hash: confirmT, type: 'signup' }).then(function (r) {
    if (r.error) { show('v-in'); $('in-err').textContent = w('linkOld'); $('in-err').hidden = false }
  })
  if (resetT) sb.auth.verifyOtp({ token_hash: resetT, type: 'recovery' }).then(function (r) {
    if (r.error) { resetting = false; show('v-in'); $('in-err').textContent = w('linkOld'); $('in-err').hidden = false } else if (!gate) { resetting = true; show('v-pw'); $('npw').focus() }
  }).catch(function () { resetting = false; show('v-in'); $('in-err').textContent = w('offline'); $('in-err').hidden = false })
  var resetting = !!resetT
  $('v-pw').addEventListener('submit', function (e) {
    e.preventDefault()
    var p = $('npw').value; $('pw-err').hidden = true
    if (p.length < 6) { $('pw-err').textContent = w('upShort'); $('pw-err').hidden = false; return }
    $('pw-go').disabled = true
    sb.auth.updateUser({ password: p }).then(function (r) {
      $('pw-go').disabled = false
      if (r.error) { $('pw-err').textContent = r.error.message; $('pw-err').hidden = false; return }
      resetting = false; $('npw').value = ''; signedIn()
    })
  })
  $('out').addEventListener('click', function () { if (busy) return; sb.auth.signOut({ scope: 'local' }) })
  // Sign out, a round button at the end of the account pill on every tab (Alex, 2 Dec: "there is no sign out anywhere")
  $('out2').addEventListener('click', function () { if (busy) return; sb.auth.signOut({ scope: 'local' }) })
  // while a sign-in waits for its two-step code (or for the check whether it needs one), the page stays signed out
  if (hope) {
    try {
      var nv = JSON.parse(localStorage.getItem('rt-nav') || '{}')
      $('tab-drive').hidden = !nv.d; $('tab-brand').hidden = !nv.b; $('tab-studio').hidden = !nv.s; $('tab-admin').hidden = !nv.a; $('who-pro').hidden = !nv.p
      var h0 = (location.hash || '').slice(1); if (/^(mine|drive|brand|admin)$/.test(h0)) tab = h0
      $('who').hidden = false; $('tabs').hidden = false
      document.querySelectorAll('#tabs [data-go]').forEach(function (b) { b.classList.toggle('on', b.dataset.go === tab || (tab === 'drive' && b.dataset.go === 'mine')) }); $('tab-set').classList.toggle('on', tab === 'brand'); tabLens()
    } catch (e) {}
  }
  var gate = false, gated = false
  /* One sign-in (Alex, 30 Dec 2026: "once you are in there, you should not have to sign in to the apps again"). The Roar
     Account's home opens this page with #roar-in. With nobody signed in here, it asks roar-connect for a code, keeps its
     secret in this tab alone and passes by the account's page, which comes back with a one-time ticket (#roar-ticket) or
     without one (#roar-none). A ticket this tab did not ask for is thrown away; whoever is signed in here is never changed. */
  var one = !!oneHash && !getting && !dropping
  if (one) {
    gate = true
    var oneKept = null
    try { oneKept = JSON.parse(sessionStorage.getItem('roar-one')); sessionStorage.removeItem('roar-one') } catch (e) {}
    var oneEnd = function () { if (!one) return; one = false; clearTimeout(oneSlow); afterIn(); sb.auth.getSession().then(noOne) }
    var oneSlow = setTimeout(oneEnd, 8000)
    /* In a window of the account's home (Alex, 2 Jan 2027: every web app opens in there, signed in) the same code and ticket pass
       between the two pages, and only themadlions.com is answered. A browser keeps what a frame stores apart from this site's own
       tab, so there RoarTransfer is always whoever the account is, and signing out of the account signs out here too. */
    var HOME = 'https://themadlions.com'
    var oneAsk = function (m) { // one word to the page around us, one answer; an empty one when it does not answer
      return new Promise(function (done) {
        var hear = function (e) { if (e.source === window.parent && e.origin === HOME && e.data && e.data.roarOne) end(e.data) }
        var end = function (v) { clearTimeout(slow); window.removeEventListener('message', hear); done(v) }
        var slow = setTimeout(function () { end({}) }, 7000)
        window.addEventListener('message', hear)
        window.parent.postMessage(m, HOME)
      })
    }
    var oneIn = async function (had) {
      var a = await oneAsk({ roarOne: 'hello' })
      if (a.roarOne === 'out') { if (had) await sb.auth.signOut({ scope: 'local' }); window.parent.postMessage({ roarOne: 'gone' }, HOME); return }
      if (a.roarOne !== 'who' || !a.id) return
      // the same person already in: left alone, unless the account has typed the code and this window has not
      if (had && had.user.id === a.id) {
        var lv = ''; try { lv = JSON.parse(atob(had.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).aal } catch (e) {}
        if (a.aal !== 'aal2' || lv === 'aal2') return
      }
      if (had) await sb.auth.signOut({ scope: 'local' })
      var d = await rcCall({ do: 'web-start', app: 'roartransfer' })
      if (!d || !d.code || !d.secret) return
      var t = await oneAsk({ roarOne: 'code', code: d.code })
      if (t.roarOne !== 'ticket' || !t.ticket) return
      var k = await rcCall({ do: 'web-trade', code: d.code, secret: d.secret, ticket: t.ticket, session: true })
      if (k && (k.session || k.token_hash)) await rcTake(k)
    }
    sb.auth.getSession().then(function (r) {
      if (oneHash[1] === 'in' && window.top !== window.self && window.parent === window.top) return oneIn(r.data.session).then(oneEnd)
      if (r.data.session || oneHash[1] === 'none' || window.top !== window.self) return oneEnd()
      if (oneHash[1] === 'in') return rcCall({ do: 'web-start', app: 'roartransfer' }).then(function (d) {
        if (!one || !d || !d.code || !d.secret) return oneEnd()
        sessionStorage.setItem('roar-one', JSON.stringify({ code: d.code, secret: d.secret }))
        location.replace('https://themadlions.com/account/os/go/#roartransfer.' + d.code)
      })
      if (!oneKept || oneKept.code !== oneHash[2]) return oneEnd()
      return rcCall({ do: 'web-trade', code: oneHash[2], secret: oneKept.secret, ticket: oneHash[3], session: true }).then(function (d) {
        if (!d || !d.session && !d.token_hash) return oneEnd()
        return rcTake(d).then(oneEnd)
      })
    }).catch(oneEnd)
  }
  // an account with a verified authenticator whose session has not typed its code yet (28 Dec 2026: asked only after the
  // password; a reload, Google, Apple or an email's link went in without it). Read from the session itself, nothing to wait for
  function codeDue(s) {
    try {
      if (!(s.user.factors || []).some(function (f) { return f.status === 'verified' })) return false
      return JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).aal !== 'aal2'
    } catch (e) { return false }
  }
  sb.auth.onAuthStateChange(function (ev, session) {
    if (gate) { gated = true; return }
    if (session && !getting && !dropping && codeDue(session)) {
      gate = gated = true; hope = false; user = null; tab = 'send'
      $('who').hidden = true; $('tabs').hidden = true; show('v-in')
      $('mfa-c').value = ''; $('mfa-err').hidden = true; rcMode(true, 'mfa'); $('mfa-c').focus()
      return
    }
    onAuth(ev, session)
  })
  function onAuth(ev, session) {
    if (getting || dropping) {
      user = session && session.user || null
      // signed in from an ended link: back to it, now with the one last download
      if (getting && user && view === 'v-in') { try { localStorage.removeItem('rt-grace') } catch (x) {} show('v-get'); load() }
      return
    }
    var was = user && user.id
    user = session && session.user || null
    $('who-mail').textContent = user ? user.email || '' : ''
    if (!user) { hope = false; try { localStorage.removeItem('rt-nav'); localStorage.removeItem('rt-own') } catch (x) {} ownKept = false; wearLook(null); $('own-logo').hidden = true; br = null; wearOwn.bg = false; pro = proMe = null; if (admPro) admPro.list = null; paintPro(); isAdmin = false; $('as-bar').hidden = true; mine = null; adm.stats = adm.list = adm.who = adm.acc = adm.usage = null; $('tab-admin').hidden = true; tab = 'send'; if (!busy) show('v-in'); loadGuest() }
    else if (resetting) { $('who').hidden = true }
    else if (view === 'v-wait' || view === 'v-in' || was !== user.id) { $('pw').value = ''; signedIn() }
    else $('who').hidden = false
    upSee()
  }
  // left the sign-in for something else: a later sign-in stays here
  $('in-guest').addEventListener('click', function () { try { localStorage.removeItem('rt-buy') } catch (e) {} paintIn() })
  function noOne(r) { if (!r.data.session && !getting && !dropping && !one) { show('v-in'); loadGuest() } }
  sb.auth.getSession().then(noOne)
  // without an account: how many of today's transfers are left
  function loadGuest() { if (user) return; bridge({ action: 'guest' }).then(function (d) { guestLeft = d.left; paint() }).catch(function () {}) }
  // one last download (Alex, 26 Oct): to sign up or in from an ended link, and back to it afterwards (also after the
  // email that confirms a new account, which lands on the home page)
  $('get-grace').addEventListener('click', function (e) {
    var up = e.target.closest('[data-gup]'), inn = e.target.closest('[data-gin]')
    if (!up && !inn) return
    try { localStorage.setItem('rt-grace', JSON.stringify({ t: getToken, at: Date.now() })) } catch (x) {}
    toIn(!!up)
  })
  function graceBack() {
    try {
      var g = JSON.parse(localStorage.getItem('rt-grace') || 'null')
      localStorage.removeItem('rt-grace')
      if (g && /^[A-Za-z0-9]{6,32}$/.test(g.t || '') && Date.now() - g.at < 864e5) { location.replace(PAGE.replace(/\/$/, '') + '/' + g.t); return true }
    } catch (x) {}
    return false
  }
  // a link's page (Alex, 6 Dec, A): top right only a Sign up for whoever has no account, to the sign-up form and back to the link after
  function upSee() {
    var onGet = !!getting && (view === 'v-get' || view === 'v-wait')
    document.documentElement.classList.toggle('is-get', onGet)
    var b = $('signup-get'); if (b) b.hidden = !onGet || !!user || hope
  }
  $('signup-get').addEventListener('click', function () {
    if (busy) return
    try { localStorage.setItem('rt-grace', JSON.stringify({ t: getToken, at: Date.now() })) } catch (x) {}
    toIn(true)
  })
  function toIn(up) { signUp = !!up; $('in-err').hidden = true; $('in-ok').hidden = true; paintIn(); show('v-in') }
  $('signin').addEventListener('click', function () { if (!busy) toIn(false) })
  $('in-guest').addEventListener('click', function (e) { e.preventDefault(); show('v-pick'); paint() })
  $('guest-n').addEventListener('click', function (e) { if (e.target.closest('[data-up]')) { e.preventDefault(); if (!busy) toIn(true) } })

  // ---- More options: folded, with a line of what is set inside (Alex, 10 Nov) ----
  function paintMore() {
    var set = []
    if ($('op-title').value.trim()) set.push(w('mTitle'))
    if ($('op-msg').value.trim()) set.push(w('mMsg'))
    if ($('op-pw').value) set.push(w('mPw'))
    if (!$('op-pay-row').hidden && $('op-pay').checked) set.push(w('mPay'))
    if (!$('op-pc-row').hidden && $('op-pc').checked) set.push(w('mPc'))
    $('op-more-s').textContent = set.length ? set.join(' · ') : w('moreS')
    $('op-more-s').classList.toggle('on', set.length > 0)
  }
  $('op-more').addEventListener('click', function () {
    var open = $('op-more-b').hidden
    $('op-more-b').hidden = !open; $('op-more').setAttribute('aria-expanded', open ? 'true' : 'false'); $('op-more').classList.toggle('open', open)
  })
  ;['op-title', 'op-msg', 'op-pw'].forEach(function (id) { $(id).addEventListener('input', paintMore) })
  ;['op-pay', 'op-pc'].forEach(function (id) { $(id).addEventListener('change', paintMore) })

  // ---- pick ----
  var files = []
  var total = function () { return files.reduce(function (n, f) { return n + f.size }, 0) }
  // what was dropped, without folders: a browser gives a folder as a file that can never be read (28 Dec 2026)
  function dropped(dt) {
    if (!dt) return []
    var fs = [].slice.call(dt.files || []), its = [].slice.call(dt.items || []).filter(function (x) { return x.kind === 'file' })
    var out = its.length === fs.length ? fs.filter(function (f, i) { var e = its[i].webkitGetAsEntry && its[i].webkitGetAsEntry(); return !(e && e.isDirectory) }) : fs
    if (out.length < fs.length) setTimeout(function () { window.alert(lang === 'el' ? 'Οι φάκελοι δεν ανεβαίνουν όπως είναι. Ρίξε τα αρχεία που έχουν μέσα, ή κάνε τον φάκελο zip.' : 'Folders cannot go up as they are. Drop the files inside, or make the folder a zip.') }, 0)
    return out
  }
  function add(list) {
    [].slice.call(list || []).forEach(function (f) { if (!files.some(function (x) { return x.name === f.name && x.size === f.size })) files.push(f) })
    paint()
  }
  function paint() {
    var MAX = lim()
    var t = total(), over = t > MAX, has = files.length > 0
    $('opts').hidden = !has
    var g = !user
    if (g && mode === 'mail') { mode = 'link'; $('mode').querySelectorAll('[data-m]').forEach(function (x) { x.classList.toggle('on', x.dataset.m === 'link') }) }
    $('mode').hidden = g; $('dur').hidden = g; document.querySelectorAll('.eco').forEach(function (x) { x.hidden = g }); $('op-notify').parentNode.hidden = g
    // Pro: the lengths their subscription gives, each with the day it ends, downloads without limit
    var P = isProNow(), D = lang === 'el' ? EL : EN
    // Locked until paid when sending (Pro): set right after the link is made (roartransfer-pro 'edit')
    $('op-pay-row').hidden = !P; if (!P) $('op-pay').checked = false
    durPaint(P, D)
    $('op-eco').hidden = g || P
    document.querySelector('.eco.dl span').textContent = P ? pw('pkDl') + '.' : (D['op.dls'] || EN['op.dls'])
    $('guest-n').hidden = !g; $('guest-n').classList.toggle('out', g && guestLeft === 0)
    if (g) $('guest-n').innerHTML = guestLeft === 0 ? w('gOut') : w('gNote')(guestLeft)
    $('op-to').hidden = mode !== 'mail'
    $('op-to').placeholder = w('to'); $('op-title').placeholder = w('title'); $('op-msg').placeholder = w('msg'); $('op-pw').placeholder = w('pw')
    $('drop').classList.toggle('has', has)
    $('drop-b').textContent = has ? w('more') : (lang === 'el' ? EL['pk.drop'] : EN['pk.drop'])
    $('drop-s').textContent = has ? w('more2') : (lang === 'el' ? EL['pk.or'] : EN['pk.or'])
    $('list').hidden = !has; $('meter').hidden = !has; $('go').hidden = !has; $('go-agree').hidden = !has
    $('list').innerHTML = files.map(function (f, n) {
      return '<li><span class="fi"><svg><use href="#' + icon(f.type) + '"/></svg></span><span class="ft"><b>' + esc(f.name) + '</b><small' + (f.size > MAX ? ' class="bad"' : '') + '>' + size(f.size) + (f.size > MAX ? ' · ' + w('tooBig')(limG()) : '') + '</small></span>'
        + '<button type="button" class="x" data-n="' + n + '" aria-label="' + w('remove') + '"><svg><use href="#i-x"/></svg></button></li>'
    }).join('')
    $('meter').classList.toggle('over', over)
    $('meter-i').style.width = Math.min(100, t / MAX * 100) + '%'
    $('meter-t').innerHTML = '<b>' + size(t) + '</b> ' + (isProNow() && spaceNow().left < SEND_MAX ? w('ofLeft')(limG()) : w('of')(limG())) + ' · ' + files.length + ' ' + (files.length === 1 ? w('file') : w('files'))
    $('go').disabled = over
    $('go-t').textContent = over ? w('over')(limG()) : mode === 'mail' ? w('goMail') : w('goLink')
    // the steps' words only when there is a choice to make (a guest has neither)
    $('st-how').hidden = g; $('st-long').hidden = g
    paintMore()
    if (view === 'v-done') paintDone()
    if (view === 'v-mine') { paintMine(); paintPro() }
    if (view === 'v-drop') paintDrop()
    if (view === 'v-admin') { paintStats(); paintStore(); paintAcc(); paintAdmList() }
    if (view === 'v-get') paintGet()
    paintIn()
  }
  // the buttons after 7 days are made here: the days left of a month, or 30 days and 3 months
  function durPaint(P, D) {
    var ds = P ? spaceNow().days : [1, 3, 7], el = lang === 'el', box = $('dur')
    box.querySelectorAll('[data-more]').forEach(function (x) { if (ds.indexOf(+x.dataset.d) < 0) x.remove() })
    ds.forEach(function (d) {
      if (box.querySelector('[data-d="' + d + '"]')) return
      var b = document.createElement('button'); b.type = 'button'; b.dataset.d = d; b.dataset.more = '1'
      b.innerHTML = '<b></b><small></small>'; box.appendChild(b)
    })
    box.querySelectorAll('[data-more] b').forEach(function (x) { var d = +x.parentNode.dataset.d; x.textContent = d === 90 ? (el ? '3 μήνες' : '3 months') : d + (el ? ' μέρες' : ' days') })
    if (ds.indexOf(DAYS) < 0) DAYS = 1
    box.classList.toggle('four', ds.length === 4); box.classList.toggle('five', ds.length === 5)
    box.querySelectorAll('[data-d]').forEach(function (x) {
      var d = +x.dataset.d, sm = x.querySelector('small'), end = Date.now() + d * 864e5, u = P && spaceNow().until ? new Date(spaceNow().until).getTime() : 0
      if (d > 7 && u && u < end) end = u
      x.classList.toggle('on', d === DAYS)
      if (!P) { sm.textContent = D[sm.dataset.t] || EN[sm.dataset.t]; return }
      sm.innerHTML = '<i>' + (el ? 'ως ' : 'until ') + '</i>' + new Date(end).toLocaleDateString(el ? 'el-GR' : 'en-GB', { day: 'numeric', month: 'short' })
    })
  }
  // what is left of the space, asked again after something went up or was deleted
  function loadSpace() {
    if (!isProNow() || busy) return
    bridge({ action: 'pro' }).then(function (d) { if (pro && d && d.space) { pro.space = d.space; if (!busy) paint() } }).catch(function () {})
  }
  $('list').addEventListener('click', function (e) { var b = e.target.closest('.x'); if (b) { files.splice(+b.dataset.n, 1); paint() } })
  $('mode').addEventListener('click', function (e) {
    var b = e.target.closest('[data-m]'); if (!b) return
    mode = b.dataset.m
    $('mode').querySelectorAll('[data-m]').forEach(function (x) { x.classList.toggle('on', x === b) })
    $('op-err').hidden = true; paint()
    if (mode === 'mail') $('op-to').focus()
  })
  $('dur').addEventListener('click', function (e) {
    var b = e.target.closest('[data-d]'); if (!b) return
    DAYS = +b.dataset.d
    $('dur').querySelectorAll('[data-d]').forEach(function (x) { x.classList.toggle('on', x === b) })
    paint()
  })
  $('op-to').addEventListener('input', function () { $('op-err').hidden = true })
  $('op-eye').addEventListener('click', function () { $('op-pw').type = $('op-pw').type === 'password' ? 'text' : 'password' })
  var emails = function () { return $('op-to').value.split(/[\s,;]+/).map(function (e) { return e.trim() }).filter(Boolean) }
  $('drop').addEventListener('click', function () { $('pick').click() })
  $('pick').addEventListener('change', function (e) { add(e.target.files); e.target.value = '' })
  var drop = $('drop')
  ;['dragenter', 'dragover'].forEach(function (k) { drop.addEventListener(k, function (e) { e.preventDefault(); drop.classList.add('over') }) })
  drop.addEventListener('dragleave', function () { drop.classList.remove('over') })
  drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('over'); add(dropped(e.dataTransfer)) })
  // a file dropped anywhere on the page counts too, instead of the browser opening it
  window.addEventListener('dragover', function (e) { e.preventDefault() })
  window.addEventListener('drop', function (e) { e.preventDefault(); if (view === 'v-pick') add(dropped(e.dataTransfer)); else if (view === 'v-drop' && !inb.done && !inb.gone) dropAdd(e.dataTransfer && e.dataTransfer.files) })

  // ---- send: each file in 16 MB pieces straight to Cloudflare R2, three at a time; a piece that fails is tried again ----
  var busy = false, stopped = false, xhrs = [], link = '', mailed = 0
  var sent = [], errs = []
  var C = 2 * Math.PI * 56
  $('ring').style.strokeDasharray = C
  // Time left (Alex, 2 Dec: "while a file uploads, show how much is left"): the speed of the last 10 seconds, so one slow
  // moment does not throw it; nothing is shown for the first 3 seconds, and the words change at most once a second.
  var eta = { pts: [], text: '', at: 0, speed: 0 }
  function etaWords(sec) {
    if (sec < 60) return w('etaS')(Math.max(1, Math.round(sec / 5) * 5 || 1))
    if (sec < 3600) { var m = Math.floor(sec / 60), s = sec < 600 ? Math.round((sec % 60) / 10) * 10 : 0; if (s === 60) { m++; s = 0 } return w('etaM')(m, s) }
    var h = Math.floor(sec / 3600); return w('etaH')(h, Math.round((sec % 3600) / 60 / 5) * 5 % 60)
  }
  function etaOf(done, all) {
    var now = Date.now()
    if (!done || done < (eta.pts.length ? eta.pts[eta.pts.length - 1].b : 0)) { eta.pts = []; eta.text = ''; eta.at = 0 }
    if (!eta.pts.length) eta.pts.push({ t: now, b: done })
    else if (now - eta.pts[eta.pts.length - 1].t >= 250) eta.pts.push({ t: now, b: done })
    while (eta.pts.length > 2 && now - eta.pts[0].t > 10000) eta.pts.shift()
    if (done >= all) { eta.text = ''; return '' }
    if (now - eta.at < 1000 && eta.text) return eta.text
    var f = eta.pts[0], dt = (now - f.t) / 1000, db = done - f.b
    if (dt < 3 || db <= 0) return eta.text || w('etaWait')
    eta.speed = db / dt; eta.at = now
    eta.text = size(eta.speed) + '/s · ' + w('etaLeft') + ' ' + etaWords((all - done) / eta.speed)
    return eta.text
  }
  function progress(done) {
    var t = total(), p = t ? Math.min(1, done / t) : 0
    var left = busy || (dvUp && !dvUp.end) ? etaOf(done, dvUp && !dvUp.end ? dvUp.total || t : t) : ''
    if (dvUp && !dvUp.end) { dvUp.done = done; dvUp.left = left; upPaint() }
    $('up-eta').textContent = left
    $('ring').style.strokeDashoffset = C * (1 - p)
    $('pct').textContent = Math.round(p * 100) + '%'
    $('up-t').textContent = size(done) + ' / ' + size(t) + ' · ' + sent.length + ' / ' + files.length + ' ' + w('sent')
  }
  // a call to the bridge, signed in
  async function bridge(body) {
    var r0 = await sb.auth.getSession(); var s0 = r0.data.session
    // without an account the bridge still answers, within the free limits
    var hd = { apikey: KEY, 'Content-Type': 'application/json' }
    if (s0) hd.Authorization = 'Bearer ' + s0.access_token
    if (viewAs === 'free') body = Object.assign({ as: 'free' }, body)
    var r = await fetch(FN, { method: 'POST', headers: hd, body: JSON.stringify(body) })
    var d = {}; try { d = await r.json() } catch (e) {}
    if (!r.ok) throw Object.assign(new Error(d.limit ? w('limit') : d.daily ? w('daily') : d.error === 'signed-out' ? 'signed-out' : d.error || ('Error ' + r.status)), { fatal: r.status < 500, limit: !!d.limit, daily: !!d.daily })
    return d
  }
  // a call that must not be lost to a moment without network: three tries
  async function thrice(body) {
    for (var n = 0; ; n++) try { return await bridge(body) } catch (e) { if (e.fatal || n >= 2) throw e; await wait(1500 * (n + 1)) }
  }
  function put(url, body, onUp) {
    return new Promise(function (ok, no) {
      if (stopped) { no(new Error('cancelled')); return }
      var x = new XMLHttpRequest()
      xhrs.push(x)
      var drop = function () { xhrs = xhrs.filter(function (y) { return y !== x }) }
      x.open('PUT', url)
      x.upload.onprogress = function (e) { onUp(e.loaded) }
      x.onload = function () { drop(); ok(x) }
      x.onerror = function () { drop(); no(new Error('offline')) }
      x.onabort = function () { drop(); no(new Error('cancelled')) }
      x.send(body)
    })
  }
  var wait = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms) }) }
  async function upOne(f, before) {
    // Pro (Alex, 25 Oct): an upload cut off (no connection, the page closed) goes on from the last finished piece when
    // the same file is sent again within 5 days (a file of hundreds of GB takes long; roartransfer-r2 keeps it 6); meanwhile it waits for the connection instead of failing
    var resume = isProNow() && !dropping, fp = 'rt-up:' + [f.name, f.size, f.lastModified, DAYS].join('|'), saved = null
    if (resume) { try { saved = JSON.parse(localStorage.getItem(fp) || 'null') } catch (e) {} }
    if (saved && (!saved.key || Date.now() - saved.t > 5 * 864e5)) saved = null
    var made = saved ? { key: saved.key, uploadId: saved.uploadId, part: saved.part } : await bridge({ action: 'create', name: f.name || 'file', size: f.size, type: f.type || '', days: DAYS, inbox: dropping ? dropSlug : undefined })
    // the size of each piece, as the bridge says (64 MB past 128 GB, else 16)
    var PART = made.part || 16 * 1024 * 1024
    var n = Math.max(1, Math.ceil(f.size / PART)), next = 1
    var urls = {}, etags = saved ? saved.etags || {} : {}, loaded = {}
    for (var k0 in etags) loaded[k0] = Math.min(PART, f.size - (k0 - 1) * PART)
    var keep = function () { if (resume) try { localStorage.setItem(fp, JSON.stringify({ key: made.key, uploadId: made.uploadId, part: PART, etags: etags, t: saved ? saved.t : Date.now() })) } catch (e) {} }
    var forget = function () { try { localStorage.removeItem(fp) } catch (e) {} }
    keep()
    var sum = function () { var t = 0; for (var k in loaded) t += loaded[k]; return t }
    var signing = null // one signing request at a time, for the next 20 pieces
    async function urlFor(i) {
      while (!urls[i]) {
        if (!signing) {
          var want = []
          for (var k = i; k <= Math.min(n, i + 19); k++) if (!urls[k] && !etags[k]) want.push(k)
          signing = bridge({ action: 'sign', key: made.key, uploadId: made.uploadId, parts: want, inbox: dropping ? dropSlug : undefined })
            .then(function (got) { for (var q in got.urls) urls[q] = got.urls[q] })
            .finally(function () { signing = null })
        }
        await signing
      }
      return urls[i]
    }
    var dead = false // a piece that failed for good: the other two stop as well
    var rest = async function (ms) { for (var t = Date.now(); Date.now() - t < ms && !stopped && !dead;) await wait(250) }
    async function worker() {
      for (;;) {
        if (stopped || dead) throw new Error('cancelled')
        var i = next++
        if (i > n) return
        if (etags[i]) continue
        var from = (i - 1) * PART, piece = f.slice(from, Math.min(from + PART, f.size)), tries = 0
        for (;;) {
          if (stopped || dead) throw new Error('cancelled')
          try {
            var r = await put(await urlFor(i), piece, function (x) { loaded[i] = x; progress(before + sum()) })
            if (r.status >= 200 && r.status < 300) { etags[i] = r.getResponseHeader('ETag') || ''; loaded[i] = piece.size; progress(before + sum()); keep(); break }
            if (r.status === 403) delete urls[i] // its signature ran out: sign it again
            throw new Error('Upload failed (' + r.status + ')')
          } catch (e) {
            if (stopped || e.message === 'cancelled' || e.fatal) throw e
            loaded[i] = 0
            if (resume && !navigator.onLine) { while (!navigator.onLine && !stopped && !dead) await wait(250); tries = 0; continue }
            if (++tries > (resume ? 20 : 6)) throw e
            await rest(Math.min(30000, 1000 * Math.pow(2, tries)))
          }
        }
      }
    }
    try { await Promise.all([worker(), worker(), worker()]) } catch (e) {
      dead = true; xhrs.slice().forEach(function (x) { x.abort() })
      // a kept upload whose pieces can no longer be signed (it was cleared): start this file afresh
      if (saved && e.fatal && !stopped) { forget(); return upOne(f, before) }
      if (stopped || !resume) { forget(); bridge({ action: 'abort', key: made.key, uploadId: made.uploadId, inbox: dropping ? dropSlug : undefined }).catch(function () {}) }
      throw e
    }
    var parts = Object.keys(etags).map(function (k) { return { n: +k, etag: etags[k] } })
    var fin
    try { fin = await thrice({ action: 'complete', key: made.key, uploadId: made.uploadId, parts: parts, name: f.name || 'file', size: f.size, type: f.type || '', days: DAYS, inbox: dropping ? dropSlug : undefined }) } catch (e) {
      if (saved && e.fatal) { forget(); return upOne(f, before) }
      throw e
    }
    forget()
    return { name: f.name, size: fin.size || f.size, type: f.type, token: fin.token, url: PAGE + fin.token, expires: fin.expires }
  }
  // the link's preview picture (Alex, 25 Oct): a frame of the first video, else the first picture, cropped to 1200x630
  // with a round play sign on a video, so the link shows it in WhatsApp, Messenger, iMessage, Slack… (roartransfer-r2
  // keeps it as og/<token>.jpg, never with a password; cloudflare/worker.js puts it in the link's Open Graph tags)
  function makeCover(list) {
    var f = list.filter(function (x) { return /^video\//.test(x.type) })[0] || list.filter(function (x) { return /^image\/(jpeg|png|webp|gif|avif)$/.test(x.type) })[0]
    if (!f) return Promise.resolve('')
    return new Promise(function (ok) {
      // a file on this device, or (f.url0) one already up, read from R2 with CORS so the canvas may be read back
      var far = !!f.url0, src = far ? f.url0 : URL.createObjectURL(f), done = false
      var end = function (v) { if (done) return; done = true; if (!far) URL.revokeObjectURL(src); ok(v || '') }
      setTimeout(end, 25000)
      // the picture, cropped to 1200x630; how dark it is (0 to 255), so a black frame can be passed over
      var paint = function (el, w0, h0) {
        var W = 1200, H = 630, c = document.createElement('canvas'), g = c.getContext('2d'), k = Math.max(W / w0, H / h0)
        c.width = W; c.height = H
        g.fillStyle = '#111'; g.fillRect(0, 0, W, H)
        g.drawImage(el, (W - w0 * k) / 2, (H - h0 * k) / 2, w0 * k, h0 * k)
        var d = g.getImageData(0, 0, W, H).data, sum = 0, n = 0
        for (var i = 0; i < d.length; i += 4 * 97) { sum += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; n++ }
        return { c: c, light: n ? sum / n : 0 }
      }
      var finish = function (c, play) {
        try {
          var g = c.getContext('2d'), W = c.width, H = c.height
          if (play) {
            g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(W / 2, H / 2, 64, 0, Math.PI * 2); g.fill()
            g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.stroke()
            g.fillStyle = '#fff'; g.beginPath(); g.moveTo(W / 2 - 18, H / 2 - 28); g.lineTo(W / 2 + 30, H / 2); g.lineTo(W / 2 - 18, H / 2 + 28); g.closePath(); g.fill()
          }
          end(c.toDataURL('image/jpeg', 0.82))
        } catch (e) { end('') }
      }
      if (!/^video\//.test(f.type)) {
        var im = new Image()
        if (far) im.crossOrigin = 'anonymous'
        im.onload = function () { try { im.naturalWidth ? finish(paint(im, im.naturalWidth, im.naturalHeight).c) : end('') } catch (e) { end('') } }
        im.onerror = function () { end('') }
        im.src = src
        return
      }
      // Alex, 5 Dec: a frame from about the 6th to 7th second, not the start (most videos open on black or a title); if that
      // one is dark, a little further on (7.5, 9 s, a third of the way), then earlier ones, else the brightest seen;
      // a video shorter than 6.5 s gives its middle first
      var v = document.createElement('video'), at = [], best = null
      v.muted = true; v.playsInline = true; v.preload = 'auto'
      if (far) v.crossOrigin = 'anonymous'
      // nothing but the dark backdrop (the browser never drew the frame): the general RoarTransfer card instead
      var next = function () { at.length ? (v.currentTime = at.shift()) : best && best.light >= 22 ? finish(best.c, true) : end('') }
      v.onloadedmetadata = function () {
        var d = isFinite(v.duration) && v.duration > 0 ? v.duration : 10
        at = [6.5, 7.5, 9, d / 3, 3, 0.8].filter(function (t) { return t < d - 0.1 })
        if (d <= 6.6) at = [d / 2].concat(at)
        // a moment of muted play makes Safari decode pictures at all; then the seeks
        var go = function () { try { v.pause() } catch (e) {} next() }
        try { var pl = v.play(); pl && pl.then ? pl.then(go, go) : go() } catch (e) { go() }
      }
      // the frame is drawn only once the browser has shown it after the seek (Safari otherwise gives the old one)
      v.onseeked = function () {
        var once = false
        var take = function () {
          if (once) return; once = true
          try {
            if (!v.videoWidth) return end('')
            var p = paint(v, v.videoWidth, v.videoHeight)
            if (p.light >= 40) return finish(p.c, true)
            if (!best || p.light > best.light) best = p
            next()
          } catch (e) { end('') }
        }
        if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(take)
        setTimeout(take, 400)
      }
      v.onerror = function () { end('') }
      v.src = src
    })
  }
  $('go').addEventListener('click', async function () {
    if (!files.length || total() > lim() || busy) return
    // by email: at least one address, and all of them must look right
    $('op-err').hidden = true
    if (mode === 'mail') {
      var list = emails(), bad = list.filter(function (e) { return !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e) })
      if (!list.length || bad.length) { $('op-err').textContent = !list.length ? w('noTo') : w('badTo')(bad[0]); $('op-err').hidden = false; return }
    }
    if (!pwPlain($('op-pw').value)) { window.alert(pw('pwLat')); $('op-pw').focus(); return }
    busy = true; stopped = false; sent = []; errs = []
    $('up-n').classList.remove('warn')
    show('v-up'); progress(0)
    var coverP = $('op-pw').value || dropping ? Promise.resolve('') : makeCover(files.slice())
    var before = 0
    for (var i = 0; i < files.length; i++) {
      if (stopped) break
      var f = files[i]
      try { sent.push(await upOne(f, before)) } catch (e) {
        if (stopped || e.message === 'cancelled') break
        if (e.limit) { errs.push(e.message); guestLeft = 0; break }
        // a Free account's 15 GB a day (Alex, 26 Oct): the files that fit went, the rest wait for tomorrow
        if (e.daily) { errs.push(e.message); break }
        errs.push(f.name + ': ' + (e.message === 'offline' ? w('offline') : e.message === 'signed-out' ? w('bad') : e.message))
      }
      before += f.size; progress(before)
    }
    // one link for everything that went up, one file or many
    link = ''; mailed = 0
    if (sent.length) {
      try {
        // a password, a lock or the emails are made by this call: without it the file's own open link is never given instead
        // (28 Dec 2026), and a network that drops for a moment is tried again
        var plain = mode === 'link' && !$('op-pw').value && !$('op-pay').checked
        var bun = await thrice({ action: 'bundle', tokens: sent.map(function (m) { return m.token }), title: $('op-title').value, message: $('op-msg').value,
          recipients: mode === 'mail' ? emails() : [], password: $('op-pw').value, notify: $('op-notify').checked, payLock: isProNow() && $('op-pay').checked,
          cover: await Promise.race([coverP, wait(8000).then(function () { return '' })]) || undefined })
        link = PAGE + bun.token
        mailed = bun.mailed || 0
        // Locked until paid, ticked when sending: the link and its files locked at once (as Details does)
        if (isProNow() && $('op-pay').checked && !bun.payLock) {
          try { await proCall({ action: 'edit', token: sent[0].token, payLock: true }) } catch (e) { errs.push(w('payFail')) }
        }
        if (bun.mailErrors && bun.mailErrors.length) errs.push(w('unmailed') + ' ' + bun.mailErrors.join(', '))
      }
      catch (e) { if (sent.length === 1 && plain) link = sent[0].url; else errs.push(e.message === 'signed-out' ? w('bad') : e.fatal ? e.message : w('linkFail')) }
    }
    busy = false
    loadGuest(); loadSpace()
    if (isAdmin && $('op-pc').checked && sent.length && !stopped) toPcloud(sent.slice())
    if (stopped && !sent.length) { show('v-pick'); paint(); return }
    if (stopped) errs.push(w('stopped'))
    show('v-done'); paintDone()
  })
  $('stop').addEventListener('click', function () { stopped = true; xhrs.slice().forEach(function (x) { x.abort() }) })
  window.addEventListener('beforeunload', function (e) { if (busy || pcBusy) { e.preventDefault(); e.returnValue = w('leave') } })

  // ---- only in my pCloud (Alex, 22 Oct; the admin alone) ----
  // the files went up to R2 as usual; pCloud now fetches each one itself (Edge Function roar-pcloud, through the hub),
  // and once a file is whole in pCloud its link points there and the copy in R2 is deleted. The page stays open meanwhile.
  var pcBusy = false
  try { $('op-pc').addEventListener('change', function () { try { localStorage.setItem('rt-pcloud', $('op-pc').checked ? '1' : '0') } catch (e) {} }) } catch (e) {}
  function pcNote(t, bad) { var n = $('done-pc'); n.hidden = !t; n.textContent = t || ''; n.classList.toggle('ok', !bad && /^(In|Στο)/.test(t)); n.classList.toggle('err', !!bad) }
  async function pcCall(body) {
    var r = await sb.functions.invoke('roar-pcloud', { body: body })
    var d = r.data || {}
    if (r.error && !d.error) { try { d = await r.error.context.json() } catch (e) { d = { error: r.error.message } } }
    if (d.error) throw new Error(d.error)
    return d
  }
  async function toPcloud(list) {
    pcBusy = true
    var el = lang === 'el', where = ''
    pcNote(el ? 'Μεταφέρεται στο pCloud σου… άφησε τη σελίδα ανοιχτή.' : 'Moving it to your pCloud… keep this page open.')
    try {
      for (var i = 0; i < list.length; i++) where = (await pcCall({ token: list[i].token })).path || where
      var left = list.map(function (m) { return m.token }), until = Date.now() + 60 * 60e3
      while (left.length && Date.now() < until) {
        await new Promise(function (ok) { setTimeout(ok, 6000) })
        for (var k = left.length - 1; k >= 0; k--) { var c = await pcCall({ action: 'check', token: left[k], only: true }); if (c.done) left.splice(k, 1) }
        if (left.length) pcNote((el ? 'Μεταφέρεται στο pCloud σου… ' : 'Moving it to your pCloud… ') + (list.length - left.length) + '/' + list.length)
      }
      if (left.length) throw new Error(el ? 'Το pCloud αργεί. Το link δουλεύει κανονικά από το RoarTransfer.' : 'pCloud is taking long. The link still works from RoarTransfer.')
      pcNote((el ? 'Στο pCloud σου μόνο: ' : 'In your pCloud only: ') + String(where).replace(/^\//, '').replace(/\/[^/]*$/, ''))
    } catch (e) { pcNote('pCloud: ' + e.message, true) }
    pcBusy = false
  }

  // ---- done ----
  function paintDone() {
    var ok = sent.length > 0
    $('done-ic').classList.toggle('fail', !ok)
    $('done-ic').innerHTML = '<svg><use href="#' + (ok ? 'i-check' : 'i-x') + '"/></svg>'
    $('done-h').textContent = !ok ? w('none') : sent.length === 1 ? w('sentOne') : w('sentMany')(sent.length)
    $('done-until').hidden = !(ok && link)
    $('done-ic').classList.toggle('fail', !(ok && link))
    if (ok) { var ms = new Date(sent[0].expires).getTime(); $('done-until').querySelector('span').textContent = w('left') + ' ' + day(ms) + ' ' + hour(ms) }
    $('done-err').hidden = !errs.length; $('done-err').textContent = errs.join(' · ')
    $('done-acts').hidden = !(ok && link)
    $('done-mailed').hidden = !mailed; $('done-mailed').textContent = mailed ? w('mailed')(mailed) : ''
    $('done-link').textContent = link
    $('done-list').hidden = !ok
    $('done-list').innerHTML = sent.map(function (m) {
      return '<li class="sent"><span class="fi"><svg><use href="#' + icon(m.type) + '"/></svg></span><span class="ft"><b>' + esc(m.name) + '</b><small>' + size(m.size) + '</small></span></li>'
    }).join('')
  }
  // copying a link (Alex, 6 Dec: Copy link did nothing in Safari): the old copy command first, inside the tap itself,
  // which every browser takes; the clipboard API only if that fails
  function copyNow(text) {
    var ok = false, ta = document.createElement('textarea')
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px'
    document.body.appendChild(ta); var keep = document.activeElement
    ta.focus(); ta.select(); try { ta.setSelectionRange(0, text.length) } catch (e) {}
    try { ok = document.execCommand('copy') } catch (e) { ok = false }
    ta.remove(); try { if (keep && keep.focus) keep.focus({ preventScroll: true }) } catch (e) {}
    if (ok) return Promise.resolve(true)
    if (!navigator.clipboard) return Promise.resolve(false)
    return navigator.clipboard.writeText(text).then(function () { return true }, function () { return false })
  }
  function copy(text, btn, word) {
    var label = btn.querySelector('span'), was = label.textContent
    var done = function (good) { label.textContent = good ? word : w('cant'); btn.classList.toggle('ok', good); setTimeout(function () { label.textContent = was; btn.classList.remove('ok') }, 1800) }
    copyNow(text).then(done)
  }
  $('copy-all').addEventListener('click', function () { if (link) copy(link, $('copy-all'), w('copied')) })
  $('again').addEventListener('click', function () { pcNote(''); files = []; sent = []; errs = []; $('op-to').value = ''; $('op-title').value = ''; $('op-msg').value = ''; $('op-pw').value = ''; show('v-pick'); paint() })

  // ---- the panels (Alex, 21 Oct): My transfers for everyone, Admin for the admin (supabase/transfer-panel.sql) ----
  var mine = null, mineF = 'on'   // Active first, no All (Alex, 2 Dec)
  var adm = { stats: null, list: null, more: false, who: null, f: 'all', busy: false }
  var ADM_PAGE = 100
  var admKnown = false
  function signedIn() {
    if (graceBack()) return
    // they came from the pricing page to sign in first: back there, to the checkout
    if (buying()) { location.replace('/pricing/#buy'); return }
    var h = (location.hash || '').slice(1)
    tab = 'send'; sendView = busy ? 'v-up' : 'v-pick'
    wantDrive = h === 'drive' || h === 'mine'
    wantBrand = h === 'brand'
    var nv0 = {}; try { nv0 = JSON.parse(localStorage.getItem('rt-nav') || '{}') || {} } catch (e) {}
    var adm0 = false; try { adm0 = localStorage.getItem('rt-admin') === '1' } catch (e) {}
    go(h === 'mine' || h === 'drive' ? 'mine' : h === 'brand' && nv0.b ? 'brand' : h === 'admin' && adm0 ? 'admin' : 'send')
    if (wantDrive && driveOk()) { wantDrive = false; go('drive') }
    if (oneStart) { var s0 = oneStart; oneStart = ''; oneShow(oneIn(s0), true) } else oneSoon()
    loadPro()
    loadMails()
    sb.rpc('roar_is_admin').then(function (r) {
      isAdmin = r.data === true; admKnown = true
      if (!isAdmin && tab === 'admin') { try { localStorage.removeItem('rt-admin') } catch (e) {} go('send') }
      if (!isAdmin) viewAs = ''
      paintAs()
      if (viewAs) isAdmin = false
      try { if (isAdmin) localStorage.setItem('rt-admin', '1') } catch (e) {}
      $('tab-admin').hidden = !isAdmin
      navKeep(); tabLens()
      if (tab === 'mine' && driveOk()) go('drive')
      if (mine) paintMine(); else paintDrive(null)
      $('op-pc-row').hidden = !isAdmin
      try { $('op-pc').checked = isAdmin && localStorage.getItem('rt-pcloud') === '1' } catch (e) {}
      if (isAdmin && h === 'admin' && tab !== 'admin') go('admin')
      // Admin opened on last time's word before this answer: now that it is sure, its numbers and lists load (Alex, 5 Dec: "Backgrounds shows nothing")
      else if (isAdmin && tab === 'admin') { loadAdmin(); paintAdmBg(); if (web.tab === 'web') loadWeb(); if (web.tab === 'design') paintDesign() }
      if (wantDrive && tab === 'mine' && driveOk()) { wantDrive = false; go('drive') }
    })
  }
  function go(t) {
    // the admin goes straight to Admin from last time's answer while this one is asked (Alex, 5 Dec: Send flashed first)
    if (t === 'admin' && !isAdmin && (admKnown || (function () { try { return localStorage.getItem('rt-admin') !== '1' } catch (e) { return true } })())) t = 'send'
    if (t === 'brand' && !brandOk()) t = 'send'
    if (t === 'drive' && !driveOk()) t = 'mine'
    // My Files is RoarDrive for whoever has it (Alex, 4 Dec: the Transfers switch is gone)
    if (t === 'mine' && driveOk()) t = 'drive'
    tab = t
    if (oneP.on) oneHide()
    try { history.replaceState(null, '', location.pathname + location.search + (t === 'send' ? '' : '#' + t)) } catch (e) {}
    // Drive (Alex, 27 Nov: "put it on the home page"): its own tab, the same page as My transfers in the Drive look
    if (t === 'mine' || t === 'drive') drive = t === 'drive'
    if (t !== 'drive') { document.documentElement.classList.remove('dv-on'); try { pvClose() } catch (e) {} }
    if (t === 'send') { show(sendView); paint() }
    else if (t === 'mine' || t === 'drive') { show('v-mine'); paintMine(); loadMine() }
    else if (t === 'brand') { show('v-brand'); br = null; paintBrandPage() }
    else { show('v-admin'); paintStats(); paintAdmList(); loadAdmin(); admPick() }
  }
  // a tab of Admin asked for from Studio's Admin page (the same row of tabs there, Alex 5 Dec)
  function admPick() { var f = ''; try { f = sessionStorage.getItem('rt-adm-f') || ''; sessionStorage.setItem('rt-adm-f', '') } catch (e) {} if (!f) return; setTimeout(function () { var b = $('adm-tab').querySelector('[data-f="' + f + '"]'); if (b) b.click() }, 0) }
  $('tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (!b) return; var t = b.dataset.go; if (t !== tab && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) { var de = document.documentElement; try { de.classList.add('rt-tabgo'); var vt = document.startViewTransition(function () { goTab(t) }), end = function () { if (vt === lastVt) de.classList.remove('rt-tabgo') }; lastVt = vt; vt.finished.then(end, end); vt.ready.catch(function () {}); return } catch (x) { de.classList.remove('rt-tabgo') } } goTab(t) })
  // a change of tab is one move (28 Dec 2026): the window that comes in does not also play its own entrance; a hidden one gets it back
  var lastVt = null
  function goTab(t) { go(t); document.querySelectorAll('main > .card').forEach(function (c) { c.classList.remove('rt-in-fwd', 'rt-in-back'); c.classList.toggle('rt-noin', !c.hidden) }) }
  // a slide left or right on the page goes to the next or the previous tab of the bar (Alex, 2 Dec); past MyBrand it opens
  // Studio (its own page). Decided after 10 px, sideways only; fields, players, sideways scrollers and open windows are left alone.
  ;(function () {
    var st = null, main = document.querySelector('main')
    var NO = 'input, textarea, select, [contenteditable], canvas, video, .aud-wave, .aud, [type=range], .dv-pv-card, .dv-pv-col, .dv-pop, .lm, .sm'
    function free(t) {
      if (!user || $('tabs').hidden || !t || !t.closest || !t.closest('main') || t.closest(NO)) return false
      var d = document.documentElement; if (d.classList.contains('lm-on') || d.classList.contains('dv-drawer')) return false
      for (var n = t; n && n !== main; n = n.parentElement) { if (n.scrollWidth > n.clientWidth + 6) { var o = getComputedStyle(n).overflowX; if (o === 'auto' || o === 'scroll') return false } }
      return true
    }
    function list() { return Array.prototype.filter.call($('tabs').children, function (b) { return !b.hidden && b.offsetParent !== null }) }
    function follow() { return !document.documentElement.classList.contains('dv-on') } // MyDrive has pieces fixed to the screen: it does not move with the finger
    function rest() { if (main.style.transform) { main.style.transition = 'transform .28s cubic-bezier(.16,1,.3,1)'; main.style.transform = ''; setTimeout(function () { main.style.transition = '' }, 300) } }
    document.addEventListener('touchstart', function (e) {
      st = null; if (e.touches.length !== 1 || !free(e.target)) return
      st = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), on: null, dx: 0 }
    }, { passive: true })
    document.addEventListener('touchmove', function (e) {
      if (!st) return
      var dx = e.touches[0].clientX - st.x, dy = e.touches[0].clientY - st.y
      if (st.on === null) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; st.on = Math.abs(dx) > Math.abs(dy) * 1.4; if (!st.on) { st = null; return } }
      st.dx = dx
      if (follow()) { main.style.transition = 'none'; main.style.transform = 'translateX(' + Math.round(dx * .3) + 'px)' }
    }, { passive: true })
    function end() {
      if (!st || !st.on) { st = null; return }
      var dx = st.dx, quick = Date.now() - st.t < 280 && Math.abs(dx) > 34; st = null
      if (Math.abs(dx) < 70 && !quick) return rest()
      var l = list(), i = -1; l.forEach(function (b, k) { if (b.classList.contains('on')) i = k })
      var to = l[i + (dx < 0 ? 1 : -1)]
      if (i < 0 || !to) return rest()
      if (to.dataset.go) {
        main.style.transition = ''; main.style.transform = ''
        goTab(to.dataset.go)
        if (main.animate && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) && follow()) main.animate([{ transform: 'translateX(' + (dx < 0 ? 36 : -36) + 'px)', opacity: .35 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(.16,1,.3,1)' })
      } else if (to.href) { if (!oneLink(to.href)) location.href = to.href }
    }
    document.addEventListener('touchend', end, { passive: true })
    document.addEventListener('touchcancel', function () { if (st && st.on && (Math.abs(st.dx) > 70)) end(); else { st = null; rest() } }, { passive: true })
  })()
  // ---- one page for the whole site (Alex, 5 Dec: "going between tabs must never reload or jump") ----
  // Studio and Settings are Studio's own program (studio/), kept alive in a frame over this page once someone is signed in:
  // a tap on Studio or Settings shows it, a tap on Send, My Files or Admin inside it hides it again, and nothing loads.
  // The address bar follows: /#studio, /#studio/p/<id>, /#settings/brand… (studio/index.html sends an old /studio/ address
  // here). A link's page (/studio/?s=…) stays a page of its own.
  var oneP = { f: null, on: false, ready: false, hash: '', from: '', last: '#/', mute: '' }
  var oneStart = /^#(studio|settings|storage)/.test(location.hash) ? location.hash : ''
  function oneIn(h) { h = h || ''; if (/^#studio/.test(h)) { var r = h.slice(7).replace(/^\//, ''); return r ? '#' + r : '#/' } return h || '#/' }
  function oneOut(h) { return /^#(settings|storage)/.test(h) ? h : '#studio' + (h && h !== '#/' && h !== '#' ? '/' + h.slice(1) : '') }
  // the frame's page always in its newest copy (Alex, 6 Dec: the browser showed Studio as it was ten minutes before):
  // build.sh puts the fingerprint of studio/index.html in this page's <meta name="rt-stu">
  function oneBase() { var m = document.querySelector('meta[name="rt-stu"]'), v = m && m.content; return '/studio/' + (v ? '?v=' + encodeURIComponent(v) : '') }
  function oneFrame(h) {
    if (oneP.f) return oneP.f
    var f = oneP.f = document.createElement('iframe')
    f.id = 'rt-stu'; f.setAttribute('aria-label', 'RoarTransfer Studio'); f.setAttribute('allow', 'autoplay; fullscreen; clipboard-read; clipboard-write'); f.allowFullscreen = true
    oneP.mute = h || '#/'
    f.src = oneBase() + (h || '#/')
    var ld = function () { if (f.classList.contains('ld')) return; f.classList.add('ld'); if (oneP.on) { document.documentElement.classList.remove('stu-wait'); try { f.contentWindow.focus() } catch (e) {} } }
    f.addEventListener('load', function () { oneP.ready = true; ld() })
    setTimeout(ld, 3000)
    document.body.appendChild(f)
    return f
  }
  function oneUrl(h) { try { history.replaceState(null, '', location.pathname + location.search + oneOut(h)) } catch (e) {} }
  function oneShow(h, now) {
    h = h || '#/'
    var fresh = !oneP.f, f = oneFrame(h), de = document.documentElement
    if (!fresh) { try { var cw = f.contentWindow; if (cw.location.hash !== h) { oneP.mute = h; cw.location.replace(oneBase() + h) } } catch (e) {} }
    if (!oneP.on) oneP.from = tab
    oneP.on = true; oneP.hash = h; oneUrl(h)
    if (f.classList.contains('ld')) de.classList.remove('stu-wait')
    if (now || matchMedia('(prefers-reduced-motion: reduce)').matches) de.classList.add('stu-now')
    de.classList.add('stu-on')
    if (now) setTimeout(function () { de.classList.remove('stu-now') }, 60)
    try { var fd = f.contentWindow.document; fd.documentElement.setAttribute('data-dir', de.getAttribute('data-dir') || 'fwd'); if (!fresh && !now && f.contentWindow.rtSlide) f.contentWindow.rtSlide(fd.getElementById('view')); if (!fresh && f.contentWindow.rtDim) f.contentWindow.rtDim(); f.contentWindow.focus() } catch (e) {}
  }
  function oneHide() {
    if (!oneP.on) return
    oneP.on = false
    var de = document.documentElement; de.classList.remove('stu-on', 'stu-wait')
    de.classList.remove('stu-undim'); void de.offsetWidth; de.classList.add('stu-undim'); clearTimeout(oneP.ud); oneP.ud = setTimeout(function () { de.classList.remove('stu-undim') }, 2700)
    try { window.focus() } catch (e) {}
  }
  function oneHome(h) {
    // a tab of this page asked for from inside Studio: '' Send, '#mine', '#drive', '#admin'; '#brand' is in Settings
    h = h || ''
    if (h === '#brand') { oneShow('#settings/brand'); return }
    var t = h.slice(1) || 'send'; if (!/^(send|mine|drive|admin)$/.test(t)) t = 'send'
    try { document.documentElement.setAttribute('data-dir', sessionStorage.getItem('rt-dir') || 'fwd') } catch (e) {}
    oneHide(); goTab(t)
    var c = document.querySelector('main > .card:not([hidden])'); if (c && window.rtSlide) rtSlide(c)
  }
  window.rtStudio = {
    home: oneHome,
    // what the frame shows now: the address bar follows it; a step of the browser's Back inside it shows it again
    at: function (h, title) {
      h = h || '#/'
      var mine = oneP.mute && (h === oneP.mute || (oneP.mute === '#/' && (h === '' || h === '#')))
      oneP.mute = ''
      if (!/^#(settings|storage)/.test(h)) { oneP.last = h; if (oneP.on) oneP.from = '' }
      oneP.hash = h
      if (oneP.on) oneUrl(h)
      else if (!mine && oneP.ready) oneShow(h)
    },
    // Settings' Back: to the tab it was opened from, or to the Studio page before it
    back: function () { if (oneP.from) oneHome(oneP.from === 'send' ? '' : '#' + oneP.from); else oneShow(oneP.last || '#/') }
  }
  // a link to Studio or Settings (the bar, the gear, a slide past the last tab) opens the frame instead of a page
  function oneLink(href) {
    var u; try { u = new URL(href, location.href) } catch (e) { return false }
    if (!user || viewAs || u.origin !== location.origin || u.pathname.indexOf('/studio/') !== 0 || u.search || !/^\/studio\/(index\.html)?$/.test(u.pathname)) return false
    oneShow(u.hash || '#/'); return true
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target === '_blank') return
    if (oneLink(a.href)) e.preventDefault()
  })
  // ready before the first tap: the frame starts a moment after the page has settled
  function oneSoon() {
    if (oneP.f || viewAs) return
    var mk = function () { if (user && !oneP.f) oneFrame('#/') }
    setTimeout(function () { if (window.requestIdleCallback) requestIdleCallback(mk, { timeout: 4000 }); else mk() }, 1200)
  }
  // the language is one for the whole page: Studio's copy follows a change made here
  document.querySelectorAll('.lang button').forEach(function (b) { b.addEventListener('click', function () { try { localStorage.setItem('rs-lang', b.dataset.lang === 'el' ? 'el' : 'en') } catch (e) {} if (oneP.f) { oneP.ready = false; try { oneP.f.contentWindow.location.reload() } catch (e) {} } }) })

  // View as: a fresh start of the page as that user, and back to Admin the same way
  function setAs(v, hash) {
    try { if (v) sessionStorage.setItem('rt-as', v); else sessionStorage.removeItem('rt-as') } catch (e) {}
    try { history.replaceState(null, '', location.pathname + location.search + hash) } catch (e) {}
    location.reload()
  }
  function paintAs() {
    $('as-bar').hidden = !viewAs
    if (viewAs) $('as-what').textContent = lang === 'el' ? (viewAs === 'pro' ? 'Βλέπεις ως Pro' : 'Βλέπεις ως Free') : (viewAs === 'pro' ? 'Viewing as Pro' : 'Viewing as Free')
  }
  $('v-admin').addEventListener('click', function (e) { var b = e.target.closest('[data-as]'); if (b) setAs(b.dataset.as, '') })
  $('as-back').addEventListener('click', function () { setAs('', '#admin') })

  var loc = function () { return lang === 'el' ? 'el-GR' : 'en-GB' }
  var fmtN = function (n) { return Number(n || 0).toLocaleString(loc()) }
  var sz = function (n) { return Number(n) > 0 ? size(Number(n)) : '0' }
  var when = function (iso) { return new Date(iso).toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: 'numeric' }) + ' ' + hour(new Date(iso).getTime()) }
  var dayD = function (d) { return new Date(d + 'T12:00:00').toLocaleDateString(loc(), { day: 'numeric', month: 'short' }) }
  var dayT = function (d) { return new Date(d).toLocaleDateString(loc(), { day: 'numeric', month: 'short' }) }
  var live = function (m) { return !m.stopped && !m.deleted && new Date(m.expires).getTime() > Date.now() }
  var nameOf = function (u) { return u.display_name || (u.username ? '@' + u.username : u.email || (u.user_id || u.id ? '?' : w('guestN'))) }
  var sum = function (l, k) { return l.reduce(function (n, m) { return n + Number(m[k] || 0) }, 0) }
  function leftText(ms) { var h = ms / 36e5; return h >= 36 ? w('daysLeft')(Math.round(h / 24)) : h >= 1 ? w('hLeft')(Math.round(h)) : w('minLeft')(Math.max(1, Math.round(h * 60))) }
  function where(m) { return m.source === 'link' ? w('byLink') : m.room_kind === 'group' ? (m.room_title || w('group')) : w('dm') }
  function tile(ic, b, s) { return '<span><i><svg><use href="#' + ic + '"/></svg></i><b>' + b + '</b><small>' + s + '</small></span>' }
  function av(u) { return '<span class="av">' + (/^https:\/\//.test(u.avatar_url || '') ? '<img src="' + esc(u.avatar_url) + '" alt="" loading="lazy">' : esc((nameOf(u).replace(/^@/, '')[0] || '?').toUpperCase())) + '</span>' }
  var note = function (t) { return '<li class="ld"><p class="empty">' + t + '</p></li>' }
  var loading = '<li class="ld"><span class="wait" aria-label="Loading"></span></li>'

  // one transfer: name, size, when, where it went, whether its link still works, how often it was downloaded
  function row(m, n, withWho) {
    var on = live(m), left = new Date(m.expires).getTime() - Date.now()
    var st = m.deleted ? '<i>' + w('deleted') + '</i>' : m.stopped ? '<i>' + w('stoppedT') + '</i>'
      : on ? '<i class="' + (left < 864e5 ? 'soon' : 'on') + '">' + w('active') + ' · ' + leftText(left) + '</i>' : '<i>' + w('expired') + '</i>'
    var counts = '<i class="dl">' + w('dls')(Number(m.downloads || 0)) + '</i>' + (Number(m.opens) ? '<i>' + w('opensN')(Number(m.opens)) + '</i>' : '')
    var by = withWho ? '<i class="dl">' + esc(nameOf(m)) + '</i>' + (m.email && m.username ? '<i>' + esc(m.email) + '</i>' : '') : ''
    var acts = ''
    if (on && m.token) acts += '<button type="button" class="cp" data-cp="' + n + '"><svg><use href="#i-link"/></svg><span>' + w('copy') + '</span></button>'
    if (on && m.source === 'link') acts += '<button type="button" class="cp stop" data-stop="' + n + '" title="' + esc(w('stopT')) + '"><svg><use href="#i-trash"/></svg><span>' + w('stop') + '</span></button>'
    // a Pro's own links (Alex, 25 Oct): expiry, password, and who opened and downloaded
    // while picking (My transfers, Select): a round check instead of the icon, only on links that can be deleted
    if (!withWho && picks) {
      var can = on && m.source === 'link', got = !!picks[n]
      // the same one quiet line as the list (Alex, 10 Nov), a round check in front
      var pbits = [sz(m.size), m.deleted ? w('deleted') : m.stopped ? w('stoppedT') : on ? leftText(left) : w('expired'), w('dls')(Number(m.downloads || 0))]
      return '<li class="tx one pickrow' + (can ? '' : ' nopick') + (got ? ' picked' : '') + (on ? '' : ' off') + '"' + (can ? ' data-pick="' + n + '"' : '') + '><span class="fi pk"><svg><use href="#i-check"/></svg></span>'
        + '<span class="ft"><b title="' + esc(m.name) + '">' + esc(m.name) + '</b><small>' + pbits.map(esc).join(' · ') + '</small></span></li>'
    }
    // My transfers (Alex, 10 Nov): one quiet line; a tap opens the link's window with everything (lmOpen)
    if (!withWho) {
      var bits = [sz(m.size), m.deleted ? w('deleted') : m.stopped ? w('stoppedT') : on ? leftText(left) : w('expired'), w('dls')(Number(m.downloads || 0))]
      return '<li class="tx one' + (on ? '' : ' off') + '" data-lm="' + esc(m.token || '') + '" data-n="' + n + '" tabindex="0" role="button"><span class="fi"><svg><use href="#' + icon(m.type) + '"/></svg>' + thumbOf(m) + '</span>'
        + '<span class="ft"><b title="' + esc(m.name) + '">' + esc(m.name) + '</b><small>' + (on && left < 864e5 ? '<em class="soon-dot"></em>' : '') + esc(bits[0]) + ' · ' + esc(bits[1]) + '<span class="dlb"> · ' + esc(bits[2]) + '</span></small></span>'
        + '<svg class="lm-chev" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></li>'
    }
    return '<li class="tx' + (on ? '' : ' off') + '"><span class="fi"><svg><use href="#' + icon(m.type) + '"/></svg></span>'
      + '<span class="ft"><b title="' + esc(m.name) + '">' + esc(m.name) + '</b><small>' + sz(m.size) + ' · ' + when(m.created_at) + ' · ' + esc(where(m)) + '</small>'
      + '<span class="chips">' + by + st + counts + '</span></span>' + (acts ? '<span class="acts">' + acts + '</span>' : '') + '</li>'
  }
  function filt(list, f, q) {
    q = (q || '').trim().toLowerCase()
    return list.filter(function (m) {
      if (f === 'on' ? !live(m) : f === 'off' ? live(m) : false) return false
      return !q || [m.name, m.type, m.room_title, m.username, m.display_name, m.email].concat((m.files || []).map(function (f) { return f.name })).concat(m.sentTo || []).some(function (x) { return (x || '').toLowerCase().indexOf(q) >= 0 })
    })
  }
  function segs(id, set) {
    $(id).addEventListener('click', function (e) {
      var b = e.target.closest('[data-f]'); if (!b) return
      $(id).querySelectorAll('[data-f]').forEach(function (x) { x.classList.toggle('on', x === b) })
      set(b.dataset.f)
    })
  }
  // Copy link and Stop on a row; Stop ends the link at once, then the file goes (Storage, the person's own folder)
  function rowActs(listId, get, reload) {
    $(listId).addEventListener('click', async function (e) {
      var c = e.target.closest('[data-cp]'), s = e.target.closest('[data-stop]')
      if (c) { copy(PAGE + get()[+c.dataset.cp].token, c, w('copied')); return }
      if (e.target.closest('[data-dsave]')) { saveDet(false); return }
      if (e.target.closest('[data-dpwoff]')) { saveDet(true); return }
      var pl = e.target.closest('[data-dpay]'); if (pl) { savePay(pl.checked); return }
      if (!s) return
      var m = get()[+s.dataset.stop]
      if (!await rtAsk(delAsk([m]))) return
      s.disabled = true
      try { await stopOne(m) } catch (x) { s.disabled = false; window.alert(x.message); return }
      reload()
    })
  }
  // one link ended and its file gone: R2 through roartransfer-r2, older Storage files through roar_transfer_stop
  // Delete (Alex, 6 Dec: "whatever I delete goes to the Bin first"): a live file goes to the Bin (its link stops, the file
  // is kept 30 days, Restore brings it back); a file already in the Bin, or ended, is deleted for good
  var binSet = {}
  function binPathsOf(m) { return (m.files && m.files.length ? m.files : [m]).map(function (f) { return f.path }).filter(function (p) { return p && p.indexOf('bundle:') !== 0 }) }
  function isBinned(m) { return binPathsOf(m).some(function (p) { return binSet[p] }) }
  async function stopOne(m) {
    var paths = binPathsOf(m); if (!paths.length) return
    var r = live(m) ? await sb.rpc('roar_transfer_bin', { paths: paths }) : await sb.rpc('roar_transfer_empty_bin', { paths: paths })
    if (r.error) throw new Error(r.error.message)
  }
  async function restoreMany(list) {
    var paths = []; list.forEach(function (m) { paths = paths.concat(binPathsOf(m)) })
    if (!paths.length) return 0
    var r = await sb.rpc('roar_transfer_restore', { paths: paths })
    if (r.error) { window.alert(r.error.message); return 0 }
    return r.data || 0
  }
  function delAsk(list) {
    var n = list.length, one = n === 1 ? '"' + (list[0].name || 'this file') + '"' : n + ' files'
    var el = lang === 'el'
    if (list.every(function (m) { return !live(m) })) return el ? 'Να σβηστ' + (n === 1 ? 'εί οριστικά το ' : 'ούν οριστικά τα ') + one + ';' : 'Delete ' + one + ' for good? ' + (n === 1 ? 'It' : 'They') + ' cannot be brought back.'
    return el ? 'Στον κάδο ' + (n === 1 ? 'το ' : 'τα ') + one + ';' + ' Ο σύνδεσμος σταματά. Τα επαναφέρεις από το Bin για 30 μέρες.' : 'Move ' + one + ' to the Bin? ' + (n === 1 ? 'Its link stops.' : 'Their links stop.') + ' You can restore ' + (n === 1 ? 'it' : 'them') + ' from the Bin for 30 days.'
  }

  // ---- Drive (Alex, 27 Nov: "a button that turns the whole page into something like Google Drive, close to our own
  // style: your files, what you sent, send it again"). Every Pro sees it (driveOk).
  // The card becomes a wide two-part page: at the left New transfer, the places (My files, Recent, Active, Ending soon,
  // Expired, Sent by email, Large files) and what is kept; at the right the search, the filters as chips that open
  // small menus (Type, People, Sent, Source), List or Grid, and the files: a list with columns that sort, or tiles with
  // each upload's picture (og/<upload>.jpg). Each file has ⋯ (Open, Copy link, Send again, Details, Delete); a tap
  // opens the link's window as the list does. ----
  var drive = false // on while the Drive tab is chosen
  var dvs = { nav: 'all', type: '', who: '', when: '', src: '', view: 'list', sort: 'date', dir: -1, cols: {} }
  try {
    var kept = JSON.parse(localStorage.getItem('rt-drive-v') || '{}')
    if (kept.view === 'grid' || kept.view === 'list') dvs.view = kept.view
    // which extra columns the list shows (Alex, 6 Dec): Access always; Sent, Expires, Size, Downloads from the ⋮ beside the views, off to start
    if (kept.cols && typeof kept.cols === 'object') dvs.cols = kept.cols
    if (/^(name|date|exp|size|dl)$/.test(kept.sort || '')) { dvs.sort = kept.sort; dvs.dir = kept.dir === 1 ? 1 : -1 }
  } catch (e) {}
  // the small menus hang on the page itself (inside the card's glass a fixed menu would be placed by the card)
  document.body.appendChild($('dv-pop'))
  // the name takes what is left; Access and the other columns keep even, close widths (Alex, 6 Dec)
  var DV_COLS = [['date', 'sent', 'minmax(64px,100px)'], ['exp', 'exp', 'minmax(80px,110px)'], ['size', 'size', 'minmax(64px,100px)'], ['dl', 'dls', 'minmax(64px,100px)']]
  function dvAcc() { return dvs.cols.access !== false } // Access is on until untucked in the ⋮ (Alex, 6 Dec)
  function dvColsTpl() { return 'minmax(200px,1fr) ' + (dvAcc() ? 'minmax(110px,170px) ' : '') + DV_COLS.filter(function (c) { return dvs.cols[c[0]] }).map(function (c) { return c[2] }).join(' ') + ' 84px' }
  function dvColsBlank() { return DV_COLS.filter(function (c) { return dvs.cols[c[0]] }).map(function () { return '<span class="c-d"></span>' }).join('') }
  function dvKeep() { try { localStorage.setItem('rt-drive-v', JSON.stringify({ view: dvs.view, sort: dvs.sort, dir: dvs.dir, cols: dvs.cols })) } catch (e) {} }
  // every Pro (Alex, 27 Nov: "open Drive to the Pros"); the admin too, unless looking as Free
  function driveOk() { return isProNow() || (isAdmin && !viewAs) || (!proKnown && proHint && !viewAs && !!user) }
  var DVW = {
    en: { got: 'Received', gotN: function (n) { return n + ' file' + (n === 1 ? '' : 's') }, files: 'My files', recent: 'Recent', active: 'Active', soon: 'Ending soon', expired: 'Bin / Expired', binEmpty: 'Empty bin', binAsk: function (n) { return 'Empty the bin? ' + n + (n === 1 ? ' item goes' : ' items go') + ' for good.' }, mailed: 'Shared', big: 'Large files',
      newT: 'New transfer', search: 'Search in your files', type: 'Type', people: 'People', when: 'Sent', src: 'Source', clear: 'Clear',
      any: 'Any time', today: 'Today', d7: 'Last 7 days', d30: 'Last 30 days', year: 'This year', linkOnly: 'Link only, no email',
      name: 'Name', to: 'Sent to', sent: 'Sent', exp: 'Expires', size: 'Size', dls: 'Downloads', open: 'Open the page', copy: 'Copy link',
      again: 'Send again', det: 'Details', del: 'Delete', list: 'List', grid: 'Grid', classic: 'Classic view', none: 'Nothing here.',
      fav: 'Add to Favorites', unfav: 'Remove from Favorites', favs: 'Favorites', linkT: 'Get link', linkF: function (n) { return 'Link to "' + n + '"' },
      linkFNote: 'It always shows what is in the folder now.', shareT: 'Share', dlT: 'Download', closeT: 'Close', noPv: 'No preview for this file.',
      stu: 'Studio Delivery', stuNone: 'No projects in the Studio yet.', openStu: 'Open in the Studio',
      up: 'Upload', access: 'Access', onlyYou: 'Only you', anyLink: 'Anyone with the link', newF: 'New folder', folders: 'Folders', move: 'Move to folder', ren: 'Rename', delF: 'Delete folder', openF: 'Open',
      mailT: 'Send by email', cancel: 'Cancel', saveT: 'Save', busyUp: 'Another upload is running. Wait for it to finish.', upStop: 'Stop', upNone: 'Nothing was uploaded',
      upping: function (a, b) { return 'Uploading ' + a + ' of ' + b }, upped: function (n) { return n === 1 ? '1 file uploaded' : n + ' files uploaded' },
      delFAsk: function (n) { return 'Delete the folder "' + n + '"? The files in it stay in My files.' }, emptyF: 'This folder is empty. Drag files here, or Upload.',
      keptT: 'Kept now', allT: 'All time', inN: function (n) { return 'in ' + n + ' transfer' + (n === 1 ? '' : 's') }, nFiles: function (n) { return n === 1 ? '1 file' : n + ' files' } },
    el: { got: 'Εισερχόμενα', gotN: function (n) { return n + (n === 1 ? ' αρχείο' : ' αρχεία') }, files: 'Τα αρχεία μου', recent: 'Πρόσφατα', active: 'Ενεργά', soon: 'Λήγουν σύντομα', expired: 'Κάδος / Έληξαν', binEmpty: 'Άδειασμα κάδου', binAsk: function (n) { return 'Να αδειάσει ο κάδος; ' + n + (n === 1 ? ' αρχείο φεύγει' : ' αρχεία φεύγουν') + ' οριστικά.' }, mailed: 'Κοινοποιημένα', big: 'Μεγάλα αρχεία',
      newT: 'Νέα αποστολή', search: 'Αναζήτηση στα αρχεία σου', type: 'Είδος', people: 'Άτομα', when: 'Στάλθηκε', src: 'Πηγή', clear: 'Καθαρισμός',
      any: 'Οποτεδήποτε', today: 'Σήμερα', d7: 'Τελευταίες 7 μέρες', d30: 'Τελευταίες 30 μέρες', year: 'Φέτος', linkOnly: 'Μόνο link, χωρίς email',
      name: 'Όνομα', to: 'Σε ποιον', sent: 'Στάλθηκε', exp: 'Λήγει', size: 'Μέγεθος', dls: 'Λήψεις', open: 'Άνοιγμα σελίδας', copy: 'Αντιγραφή link',
      again: 'Στείλε ξανά', det: 'Λεπτομέρειες', del: 'Διαγραφή', list: 'Λίστα', grid: 'Πλέγμα', classic: 'Κανονική προβολή', none: 'Τίποτα εδώ.',
      fav: 'Στα Αγαπημένα', unfav: 'Αφαίρεση από τα Αγαπημένα', favs: 'Αγαπημένα', linkT: 'Link φακέλου', linkF: function (n) { return 'Link για "' + n + '"' },
      linkFNote: 'Δείχνει πάντα ό,τι έχει ο φάκελος τώρα.', shareT: 'Κοινοποίηση', dlT: 'Λήψη', closeT: 'Κλείσιμο', noPv: 'Δεν υπάρχει προεπισκόπηση για αυτό το αρχείο.',
      stu: 'Studio Delivery', stuNone: 'Δεν έχεις ακόμα projects στο Studio.', openStu: 'Άνοιγμα στο Studio',
      up: 'Ανέβασμα', access: 'Πρόσβαση', onlyYou: 'Μόνο εσύ', anyLink: 'Όποιος έχει το link', newF: 'Νέος φάκελος', folders: 'Φάκελοι', move: 'Μετακίνηση σε φάκελο', ren: 'Μετονομασία', delF: 'Διαγραφή φακέλου', openF: 'Άνοιγμα',
      mailT: 'Αποστολή με email', cancel: 'Άκυρο', saveT: 'Αποθήκευση', busyUp: 'Ανεβαίνει ήδη κάτι. Περίμενε να τελειώσει.', upStop: 'Διακοπή', upNone: 'Δεν ανέβηκε τίποτα',
      upping: function (a, b) { return 'Ανεβαίνει ' + a + ' από ' + b }, upped: function (n) { return n === 1 ? 'Ανέβηκε 1 αρχείο' : 'Ανέβηκαν ' + n + ' αρχεία' },
      delFAsk: function (n) { return 'Να διαγραφεί ο φάκελος "' + n + '"; Τα αρχεία του μένουν στα Αρχεία μου.' }, emptyF: 'Ο φάκελος είναι άδειος. Σύρε αρχεία εδώ, ή κάνε Ανέβασμα.',
      keptT: 'Ενεργά τώρα', allT: 'Συνολικά', inN: function (n) { return 'σε ' + n + (n === 1 ? ' αποστολή' : ' αποστολές') }, nFiles: function (n) { return n === 1 ? '1 αρχείο' : n + ' αρχεία' } }
  }
  function dv(k) { return (DVW[lang] || DVW.en)[k] }
  var DV_NAV = [
    ['all', '<path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h3.6l2 2H18a2.5 2.5 0 0 1 2.5 2.5V17A2.5 2.5 0 0 1 18 19.5H6A2.5 2.5 0 0 1 3.5 17z"/>', 'files'],
    ['expired', '<circle cx="12" cy="12" r="8"/><path d="m9 9 6 6M15 9l-6 6"/>', 'expired'],
    ['mailed', '<circle cx="17.5" cy="6" r="2.5"/><circle cx="6.5" cy="12" r="2.5"/><circle cx="17.5" cy="18" r="2.5"/><path d="m8.7 10.8 6.6-3.6M8.7 13.2l6.6 3.6"/>', 'mailed']
  ]
  var DV_STAR = '<path d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z"/>'
  var DV_FOLD = '<path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h3.6l2 2H18a2.5 2.5 0 0 1 2.5 2.5V17A2.5 2.5 0 0 1 18 19.5H6A2.5 2.5 0 0 1 3.5 17z"/>'
  function sv(p, cls) { return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + p + '</g></svg>' }
  var DV_IC = {
    video: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="m10 9.2 5 2.8-5 2.8z" fill="currentColor"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m20.5 16-5-5-9.5 9"/>',
    audio: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    other: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    many: '<path d="M8 7V5.5A1.5 1.5 0 0 1 9.5 4h9A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H17"/><rect x="4" y="8" width="12" height="12" rx="2"/>'
  }
  var DV_EXT = /\.(mp3|wav|wave|aif|aiff|flac|m4a|aac|ogg|opus)$/i
  function kindOfName(f) { var t = f.type || ''; return /^video\//.test(t) ? 'video' : /^image\//.test(t) ? 'image' : /^audio\//.test(t) || DV_EXT.test(f.name || '') ? 'audio' : 'other' }
  // a small picture of a video or a photo in its row's icon (Alex, 2 Dec: "a thumbnail, something light"): the link's own preview picture, asked only for rows in sight, and only while the link lives
  function thumbOf(m) { var k = ''; try { k = dvKindOf(m) } catch (e) {} return live(m) && m.cover && (k === 'video' || k === 'image') ? '<img class="row-pic" src="/og/' + esc(m.cover) + '.jpg" alt="" loading="lazy" decoding="async" data-gone>' : '' }
  function dvKindOf(m) {
    if (!m.files) return kindOfName(m)
    var n = {}; m.files.forEach(function (f) { var k = kindOfName(f); n[k] = (n[k] || 0) + 1 })
    return Object.keys(n).sort(function (a, b) { return n[b] - n[a] })[0] || 'other'
  }
  // a stopped link is gone for good, unless it sits in the Bin (deleted in the last 30 days, kept until the Bin is emptied)
  function dvAll() { return (mine || []).filter(function (m) { return !m.stopped || m.binned }) }
  function inNav(m, k) {
    // a received file: in its drop's folder in Received (f:gd:<drop>), in my folders and Favorites, in the bin once ended
    if (k.indexOf('f:gd:') === 0) return !!m.got && live(m) && m.drop === k.slice(5)
    if (k === 'got') return false
    if (m.got && k.indexOf('f:') !== 0) return k === 'expired' ? !live(m) : false
    var age = Date.now() - new Date(m.created_at).getTime(), left = new Date(m.expires).getTime() - Date.now()
    if (k.indexOf('f:') === 0) { var fv0 = dvFav(); return fv0 && k.slice(2) === fv0.id ? live(m) && isFav(m) : live(m) && dvFolderOf(m) === k.slice(2) }
    return k === 'all' ? live(m) && !dvFolderOf(m) : k === 'recent' ? age < 7 * 864e5 : k === 'active' ? live(m) : k === 'soon' ? live(m) && left < 864e5
      : k === 'expired' ? !live(m) : k === 'mailed' ? !!(m.sentTo && m.sentTo.length) : k === 'big' ? Number(m.size || 0) >= 1024 * 1024 * 1024 : true
  }
  function inWhen(m) {
    if (!dvs.when) return true
    var t = new Date(m.created_at), now = new Date()
    if (dvs.when === 'today') return t.toDateString() === now.toDateString()
    if (dvs.when === 'd7') return now - t < 7 * 864e5
    if (dvs.when === 'd30') return now - t < 30 * 864e5
    if (dvs.when === 'year') return t.getFullYear() === now.getFullYear()
    return true
  }
  // search that reads Greek as people type it (Alex, 6 Dec): accents or none, ι / η / υ / ει / οι alike, ο / ω, ε / αι, and Greeklish
  var GR_DI = [['ου', 'u'], ['ει', 'i'], ['οι', 'i'], ['υι', 'i'], ['αι', 'e'], ['μπ', 'b'], ['ντ', 'd'], ['γκ', 'g'], ['γγ', 'g']]
  var GR_1 = { α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'ks', ο: 'o', π: 'p', ρ: 'r', σ: 's', τ: 't', υ: 'i', φ: 'f', χ: 'h', ψ: 'ps', ω: 'o' }
  function sFold(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ') }
  function sPhon(x) {
    var t = sFold(x)
    GR_DI.forEach(function (d) { t = t.split(d[0]).join(d[1]) })
    t = t.replace(/[α-ω]/g, function (c) { return GR_1[c] || c })
    t = t.replace(/ch|kh/g, 'h').replace(/ou/g, 'u').replace(/ei|oi|yi|y/g, 'i').replace(/ai/g, 'e').replace(/w/g, 'o').replace(/8/g, 'th').replace(/mp/g, 'b').replace(/nt/g, 'd').replace(/gk|gg/g, 'g').replace(/x/g, 'ks').replace(/c/g, 'k')
    return t.replace(/[^a-z0-9]+/g, ' ').replace(/(.)\1+/g, '$1').trim()
  }
  // a matcher for one query: 1 when the words are there as written (accents aside), 2 when they sound the same; the words found that way are kept as suggestions
  function sMatcher(q) {
    var f = sFold(q).trim(), raw = String(q || '').toLowerCase()
    var keys = [raw, raw.replace(/h/g, 'i'), raw.replace(/x/g, 'h'), raw.replace(/h/g, 'i').replace(/x/g, 'h')].map(sPhon).filter(function (k, i, a) { return k.length >= 3 && a.indexOf(k) === i })
    var sugg = []
    return {
      on: !!f, sugg: sugg,
      test: function (texts) {
        if (!f) return 1
        var hit = 0
        texts.forEach(function (x) {
          if (hit === 1 || !x) return
          if (sFold(x).indexOf(f) >= 0) { hit = 1; return }
          var p = sPhon(x)
          if (keys.some(function (k) { return p.indexOf(k) >= 0 })) {
            hit = 2
            var ws = String(x).split(/[\s_\-.,()]+/).filter(function (w) { var pw2 = sPhon(w); return pw2 && keys.some(function (k) { return pw2.indexOf(k.split(' ')[0]) >= 0 }) })
            var s0 = ws.length ? ws.join(' ') : String(x)
            if (sugg.length < 4 && sugg.indexOf(s0) < 0) sugg.push(s0)
          }
        })
        return hit
      }
    }
  }
  var dvSugg = []
  function dvList() {
    var q = ($('dv-q').value || '').trim().toLowerCase(), mt = sMatcher(q)
    var list = dvAll().filter(function (m) {
      if (!inNav(m, dvs.nav) || !inWhen(m)) return false
      if (dvs.type && (dvs.type === 'other' ? /^(video|image)$/.test(dvKindOf(m)) : dvKindOf(m) !== dvs.type)) return false
      if (dvs.who === '-' ? m.sentTo && m.sentTo.length : dvs.who && (m.sentTo || []).indexOf(dvs.who) < 0) return false
      if (dvs.src && where(m) !== dvs.src) return false
      return !q || mt.test([m.name, m.title].concat((m.files || []).map(function (f) { return f.name })).concat(m.sentTo || []))
    })
    dvSugg = mt.sugg
    var key = { name: function (m) { return String(m.name || '').toLowerCase() }, date: function (m) { return new Date(m.created_at).getTime() }, exp: function (m) { return new Date(m.expires).getTime() }, size: function (m) { return Number(m.size || 0) }, dl: function (m) { return Number(m.downloads || 0) } }[dvs.sort]
    list.sort(function (a, b) { var x = key(a), y = key(b); return (x < y ? -1 : x > y ? 1 : 0) * dvs.dir })
    return list
  }
  function dvShort(ms) { return new Date(ms).toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: new Date(ms).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }) }
  function dvChip(k, label, val) {
    return '<button type="button" class="dv-chip' + (val ? ' on' : '') + '" data-chip="' + k + '"><span>' + esc(val || label) + '</span>' + sv('<path d="m7 10 5 5 5-5"/>', 'dv-car') + '</button>'
  }
  // the foot of the files (Alex, 6 Dec): at the left how many files are shown and how big, at the right a slider that
  // makes the tiles and the rows bigger or smaller (--dvz on #dv, 0.7 to 1.5, kept in rt-drive-z)
  function footSet(n, bytes) {
    $('dv-foot').hidden = false; delete $('dv-finfo').dataset.sel
    $('dv-finfo').textContent = n ? n + (n === 1 ? ' file' : ' files') + ' · ' + sz(bytes) : 'No files'
  }
  ;(function () {
    var z = 1; try { z = Math.min(1.5, Math.max(0.7, parseFloat(localStorage.getItem('rt-drive-z')) || 1)) } catch (e) {}
    var r = $('dv-zoom'); r.value = z
    var put = function () { var v = +r.value; $('dv').style.setProperty('--dvz', v); r.style.setProperty('--p', ((v - 0.7) / 0.8 * 100) + '%') }
    put()
    r.addEventListener('input', put)
    // a double click puts the size back to where it starts, for the tiles and the rows (Alex, 6 Dec)
    r.addEventListener('dblclick', function () { r.value = 1; put(); try { localStorage.removeItem('rt-drive-z') } catch (e) {} })
    r.addEventListener('change', function () { try { localStorage.setItem('rt-drive-z', r.value) } catch (e) {} })
  })()
  // ---- Received as files (Alex, 6 Dec: "My Files is a drive: what people send me shows as files, one by one, like my
  // own"): every file of every drop on my page (roar_transfer_inbox_files, last 30 days), each a tile or a row with who
  // sent it; its picture (a photo itself, a video's frame) comes from the file, asked only for what is shown; a tap
  // opens a photo or a video big, anything else downloads; the round arrow on its corner downloads. ----
  var gotView = {}, gotAsk = {}
  async function gotLook(f) {
    if (gotView[f.token] || gotAsk[f.token]) return gotView[f.token]
    gotAsk[f.token] = 1
    var hd = {}
    try { var s0 = (await sb.auth.getSession()).data.session; if (s0) hd.Authorization = 'Bearer ' + s0.access_token } catch (e) {}
    try {
      var d = await fetch(URL_ + '/functions/v1/roar-transfer-get?t=' + encodeURIComponent(f.token), { headers: hd }).then(function (r) { return r.json() })
      if (d && !d.error) gotView[f.token] = { url: d.url || '', view: d.view || '' }
    } catch (e) {}
    delete gotAsk[f.token]
    return gotView[f.token]
  }
  function gotPicIn(el, f) {
    var v = gotView[f.token]; if (!v || !v.view || el.querySelector('img, video')) return
    var k = kindOfName(f)
    if (k === 'image') el.insertAdjacentHTML('beforeend', '<img class="row-pic" src="' + esc(v.view) + '" alt="" loading="lazy" decoding="async">')
    else if (k === 'video') el.insertAdjacentHTML('beforeend', '<video class="row-pic" src="' + esc(v.view) + '#t=0.5" muted playsinline preload="metadata"></video>')
  }
  function gotPictures(list) {
    var q = list.filter(function (f) { var k = kindOfName(f); return (k === 'image' || k === 'video') }).slice(0, 80), i = 0
    var next = function () {
      if (i >= q.length) return
      var f = q[i++]
      Promise.resolve(gotLook(f)).then(function () {
        Array.prototype.forEach.call($('dv-body').querySelectorAll('[data-gpic="' + f.token + '"]'), function (el) { gotPicIn(el, f) })
        next()
      })
    }
    next(); next(); next(); next()
  }
  var KIND_LABEL = function (k) { return w('k_' + k) }
  function paintDrive(shown) {
    var ok = driveOk(), on = ok && drive
    $('tab-drive').hidden = !ok
    $('tab-studio').hidden = !ok // Studio is part of Pro (Alex, 2 Dec), as MyDrive
    $('v-mine').classList.toggle('is-drive', on)
    $('dv').hidden = !on
    document.documentElement.classList.toggle('dv-on', on)
    if (!on) dvDrawer(false)
    if (!on || !shown) return on
    if (picks) picks = null
    var all = dvAll()
    // the places, each with how many
    // Received (Alex, 27 Nov: "a folder with what they send me"): what came in through the Pro page roartransfer.com/u/<name>
    var got = pro && pro.received ? pro.received : null
    if (dvs.nav === 'got' && !got) dvs.nav = 'all'
    if (dvs.nav.indexOf('f:gd:') === 0 ? !all.some(function (m) { return m.got && live(m) && m.drop === dvs.nav.slice(5) }) : dvs.nav.indexOf('f:') === 0 ? !dvFolder(dvs.nav.slice(2)) : dvs.nav !== 'got' && !DV_NAV.some(function (n) { return n[0] === dvs.nav })) dvs.nav = 'all'
    var navBtn = function (key, ic, label, c) { return '<button type="button" data-nav="' + key + '"' + (dvs.nav === key ? ' class="on"' : '') + '>' + sv(ic) + '<span>' + esc(label) + '</span><em>' + c + '</em></button>' }
    // the order (Alex, 6 Dec): My files, Received, Favorites, Shared, Studio Delivery, Expired, then FOLDERS with a fine line beside it and one's own folders
    var navOf = function (key) { var n = DV_NAV.filter(function (x) { return x[0] === key })[0]; return navBtn(n[0], n[1], dv(n[2]), all.filter(function (m) { return inNav(m, n[0]) }).length) }
    var foldBtn = function (f) {
      var c = all.filter(function (m) { return inNav(m, 'f:' + f.id) }).length
      return '<button type="button" data-nav="f:' + f.id + '" data-fold="' + f.id + '"' + (dvs.nav === 'f:' + f.id ? ' class="on"' : '') + '>' + sv(f.kind === 'fav' ? DV_STAR : DV_FOLD) + '<span>' + esc(f.kind === 'fav' ? dv('favs') : f.name) + '</span><em>' + c + '</em></button>'
    }
    var favF = dvF.list.filter(function (f) { return f.kind === 'fav' })
    H('dv-nav').innerHTML = navOf('all')
      + (got ? navBtn('got', '<path d="M4 13.5V17a2.5 2.5 0 0 0 2.5 2.5h11A2.5 2.5 0 0 0 20 17v-3.5"/><path d="M12 4v10M8 10.5l4 4 4-4"/>', dv('got'), all.filter(function (m) { return m.got && live(m) }).length) : '')
      + favF.map(foldBtn).join('')
      + navOf('mailed') + navOf('expired')
      + '<span class="dv-nav-k dv-nav-kl">' + esc(dv('folders')) + '</span>'
      + dvF.list.filter(function (f) { return f.kind !== 'fav' }).map(foldBtn).join('')
    // what is kept
    var act = all.filter(live), actSz = sum(act, 'size'), allSz = sum(all, 'size')
    H('dv-store').innerHTML = '<span class="dv-st-k">' + esc(dv('keptT')) + '</span><b>' + esc(sz(actSz)) + '</b><small>' + esc(dv('inN')(act.length)) + '</small>'
      + '<i class="dv-bar"><i style="width:' + (allSz ? Math.max(2, Math.round(actSz / allSz * 100)) : 0) + '%"></i></i>'
      + '<small>' + esc(dv('allT')) + ' · ' + esc(sz(allSz)) + ' · ' + esc(w('dls')(sum(all, 'downloads'))) + '</small>'
    $('dv-q').placeholder = dv('search')
    var inF = dvs.nav.indexOf('f:') === 0 ? dvFolder(dvs.nav.slice(2)) : null
    $('dv-title').textContent = inF ? (inF.kind === 'fav' ? dv('favs') : inF.name) : dvs.nav === 'got' ? dv('got') : dv((DV_NAV.filter(function (n) { return n[0] === dvs.nav })[0] || DV_NAV[0])[2])
    // no titles over the places: the side already says where you are (Alex, 6 Dec); only a Studio project keeps its name with its back
    var inDrop = dvs.nav.indexOf('f:gd:') === 0 ? dvs.nav.slice(5) : ''
    $('dv-title').hidden = !(dvs.nav === 'studio' && dvs.sp) && !inDrop
    // inside one drop in Received: its sender's name with a back to Received
    if (inDrop) { var dm = all.filter(function (m) { return m.got && m.drop === inDrop })[0]; H('dv-title').innerHTML = '<button type="button" class="dv-up-back" id="dv-gd-up" aria-label="Back">' + sv('<path d="m14.5 6-6 6 6 6"/>') + '</button>' + esc(dm ? dm.from : dv('got')) }
    if (dvs.nav === 'studio') {
      loadStudio()
      H('dv-title').innerHTML = (dvs.sp ? '<button type="button" class="dv-up-back" id="dv-stu-up" aria-label="Back">' + sv('<path d="m14.5 6-6 6 6 6"/>') + '</button>' : '') + esc(stuTitle())
      H('dv-chips').innerHTML = ''; $('dv-chips').hidden = true; $('dv-sortbtn').hidden = true; $('dv-flink').classList.remove('show'); $('dv-v-bin').classList.remove('show'); $('dv-foot').hidden = false
      Array.prototype.forEach.call($('dv-views').querySelectorAll('[data-v]'), function (b) { b.classList.toggle('on', b.dataset.v === dvs.view) }); $('dv-views').classList.toggle('is-list', false)
      Array.prototype.forEach.call($('dv-kinds').children, function (b) { b.classList.toggle('on', dvs.type === b.dataset.kind) })
      paintStudio(); return true
    }
    $('dv-new').querySelector('span').textContent = dv('newT')
    $('dv-up').querySelector('span').textContent = dv('up')
    $('dv-newf').querySelector('span').textContent = dv('newF')
    $('dv-exit').title = $('dv-exit').ariaLabel = dv('classic')
    Array.prototype.forEach.call($('dv-views').querySelectorAll('[data-v]'), function (b) { b.classList.toggle('on', b.dataset.v === dvs.view); b.title = dv(b.dataset.v) })
    // the ⋮ for the columns only in the list; it folds away in the big tiles (Alex, 6 Dec)
    $('dv-views').classList.toggle('is-list', dvs.view === 'list'); $('dv-colsbtn').tabIndex = dvs.view === 'list' ? 0 : -1
    var SORT_L = { name: dv('name'), date: dv('sent'), exp: dv('exp'), size: dv('size'), dl: dv('dls') }
    H('dv-sortbtn').innerHTML = '<span>' + esc(SORT_L[dvs.sort]) + '</span>' + sv(dvs.dir > 0 ? '<path d="M12 19V5M6.5 10.5 12 5l5.5 5.5"/>' : '<path d="M12 5v14M6.5 13.5 12 19l5.5-5.5"/>')
    $('dv-sortbtn').hidden = dvs.nav === 'got'
    // Bin / Expired (Alex, 6 Dec): no title and no filters there, an Empty bin button at the right
    var inBin = dvs.nav === 'expired'
    $('dv-v-bin').classList.toggle('show', inBin); $('dv-v-bin').tabIndex = inBin ? 0 : -1; $('dv-v-bin').disabled = !binPaths().length
    $('dv-v-bin').querySelector('span').textContent = dv('binEmpty')
    if (inBin) { $('dv-title').hidden = true; $('dv-sortbtn').hidden = true }
    var whenL = { today: dv('today'), d7: dv('d7'), d30: dv('d30'), year: dv('year') }
    // no filter row any more (Alex, 6 Dec): the kinds are three signs beside the views
    $('dv-chips').hidden = true; dvs.who = dvs.when = dvs.src = ''
    Array.prototype.forEach.call($('dv-kinds').children, function (b) { b.classList.toggle('on', dvs.type === b.dataset.kind) })
    H('dv-chips').innerHTML = dvChip('type', dv('type'), dvs.type ? KIND_LABEL(dvs.type) : '')
      + dvChip('who', dv('people'), dvs.who === '-' ? dv('linkOnly') : dvs.who)
      + dvChip('when', dv('when'), whenL[dvs.when] || '')
      + dvChip('src', dv('src'), dvs.src)
      + (dvs.type || dvs.who || dvs.when || dvs.src ? '<button type="button" class="dv-chip clr" data-chip="clear">' + esc(dv('clear')) + '</button>' : '')
    var list = dvList()
    footSet(list.reduce(function (n, m) { return n + (m.files && m.files.length ? m.files.length : 1) }, 0), list.reduce(function (n, m) { return n + Number(m.size || 0) }, 0))
    var q2 = ($('dv-q').value || '').trim().toLowerCase()
    // Maybe you mean: the names the search found by sound (ι for η, Greeklish), a tap puts one in the search
    H('dv-sugg').innerHTML = dvSugg.length ? '<span>' + esc(lang === 'el' ? 'Μήπως εννοείς' : 'Maybe you mean') + '</span>' + dvSugg.map(function (x) { return '<button type="button" data-sugg="' + esc(x) + '">' + esc(x) + '</button>' }).join('') : ''
    $('dv-sugg').hidden = !dvSugg.length
    // folders live only in the side, never among the files (Alex, 6 Dec)
    // Received: each drop a folder, named by who sent it (Alex, 6 Dec: "not loose, each in its own folder")
    var folds = []
    if (dvs.nav === 'got') {
      var seenD = {}
      all.forEach(function (m) { if (m.got && live(m) && !seenD[m.drop]) { seenD[m.drop] = 1; folds.push({ id: 'gd:' + m.drop, name: m.from, drop: true }) } })
    }
    flinkSet(inF ? 'folder' : dvs.nav === 'got' || inDrop ? (pro && pro.slug ? 'page' : '') : '')
    if (dvs.nav === 'got') { var gn = all.filter(function (m) { return m.got && live(m) }); $('dv-finfo').textContent = folds.length ? folds.length + (folds.length === 1 ? ' sender' : ' senders') + ' · ' + gn.length + (gn.length === 1 ? ' file' : ' files') + ' · ' + sz(sum(gn, 'size')) : 'No files' }
    var fcount = function (f) { return all.filter(function (m) { return inNav(m, 'f:' + f.id) }).length }
    if (!list.length && !folds.length) { H('dv-body').innerHTML = '<p class="dv-empty">' + sv(inF ? DV_FOLD : DV_IC.many) + '<span>' + esc(inF ? dv('emptyF') : dvs.nav === 'got' ? pw('noneGot') : all.length ? dv('none') : w('noneYet')) + '</span></p>'; return true }
    var icon2 = function (m, k) { return '<span class="dv-ic" style="--kc:' + KC[k] + '"' + (m.got ? ' data-gpic="' + esc(m.token) + '"' : '') + '>' + sv(m.files && m.files.length > 1 ? DV_IC.many : DV_IC[k]) + thumbOf(m) + '</span>' }
    var star = function (n) { var on = isFav(mine[n]); return live(mine[n]) ? '<button type="button" class="dv-star' + (on ? ' on' : '') + '" data-star="' + n + '" aria-label="' + esc(on ? dv('unfav') : dv('fav')) + '" title="' + esc(on ? dv('unfav') : dv('fav')) + '">' + sv(DV_STAR) + '</button>' : '' }
    var more = function (n) { return '<button type="button" class="dv-more" data-more="' + n + '" aria-label="More">' + sv('<circle cx="12" cy="5.5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="18.5" r="1.3" fill="currentColor"/>') + '</button>' }
    if (dvs.view === 'list') {
      var th = function (k, label) { return '<button type="button" class="dv-th' + (k === 'date' ? ' col-s' : k === 'dl' ? ' col-dl' : '') + (dvs.sort === k ? ' on' : '') + '" data-sort="' + k + '">' + esc(label) + (dvs.sort === k ? sv(dvs.dir > 0 ? '<path d="M12 19V5M6.5 10.5 12 5l5.5 5.5"/>' : '<path d="M12 5v14M6.5 13.5 12 19l5.5-5.5"/>', 'dv-ar') : '') + '</button>' }
      H('dv-body').innerHTML = '<div class="dv-table dv-cols" style="--dvcols:' + dvColsTpl() + '"><div class="dv-tr dv-thead">' + th('name', dv('name')) + (dvAcc() ? '<span class="c-to">' + esc(dv('access')) + '</span>' : '') + (dvs.cols.date ? th('date', dv('sent')) : '') + (dvs.cols.exp ? th('exp', dv('exp')) : '') + (dvs.cols.size ? th('size', dv('size')) : '') + (dvs.cols.dl ? th('dl', dv('dls')) : '') + '<span></span></div>'
        + folds.map(function (f) {
          return '<div class="dv-tr dv-ftr" data-fold="' + f.id + '" role="button" tabindex="0"' + (f.drop ? ' draggable="true"' : '') + '><span class="c-name"><span class="dv-ic dv-fic">' + sv(DV_FOLD) + '</span><span class="dv-nm"><b>' + esc(f.name) + '</b><small class="keep">' + esc(dv('nFiles')(fcount(f))) + '</small></span></span>' + (dvAcc() ? '<span class="c-to"></span>' : '') + dvColsBlank() + '<span class="c-m"><button type="button" class="dv-more" data-fmore="' + f.id + '" aria-label="More">' + sv('<circle cx="12" cy="5.5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="18.5" r="1.3" fill="currentColor"/>') + '</button></span></div>'
        }).join('')
        + list.map(function (m) {
          var n = mine.indexOf(m), k = dvKindOf(m), on2 = live(m), left = new Date(m.expires).getTime() - Date.now()
          // Access (Alex, 6 Dec): the people it was sent to, the chat it went to, anyone with the link once someone has opened it, else only you
          var to = m.got ? '<span class="dv-to"><b>' + esc(m.from) + '</b></span>' : m.sentTo && m.sentTo.length ? '<span class="dv-to"><b>' + esc(m.sentTo[0]) + '</b>' + (m.sentTo.length > 1 ? '<em>+' + (m.sentTo.length - 1) + '</em>' : '') + '</span>'
            : m.source !== 'link' ? '<span class="dv-to dim">' + esc(where(m)) + '</span>'
            : '<span class="dv-to dim">' + esc(Number(m.downloads || 0) > 0 ? dv('anyLink') : dv('onlyYou')) + '</span>'
          var ex = m.deleted ? w('deleted') : on2 ? leftText(left) : w('expired')
          return '<div class="dv-tr' + (on2 ? '' : ' off') + '" data-dn="' + n + '" role="button" tabindex="0" draggable="' + (on2 ? 'true' : 'false') + '">'
            + '<span class="c-name">' + icon2(m, k) + '<span class="dv-nm"><b title="' + esc(m.name) + '">' + esc(m.name) + '</b>' + (m.files && m.files.length > 1 ? '<small>' + esc(dv('nFiles')(m.files.length)) + '</small>' : '') + '<small class="dv-mob">' + esc(dv('sent')) + ' ' + esc(dvShort(new Date(m.created_at).getTime())) + ' · ' + esc(sz(m.size)) + '</small></span></span>'
            + (dvAcc() ? '<span class="c-to">' + to + '</span>' : '')
            + (dvs.cols.date ? '<span class="c-d col-s">' + esc(dvShort(new Date(m.created_at).getTime())) + '</span>' : '')
            + (dvs.cols.exp ? '<span class="c-d' + (on2 && left < 864e5 ? ' soon' : '') + '">' + esc(ex) + '</span>' : '')
            + (dvs.cols.size ? '<span class="c-d">' + esc(sz(m.size)) + '</span>' : '')
            + (dvs.cols.dl ? '<span class="c-d col-dl">' + Number(m.downloads || 0) + '</span>' : '')
            + '<span class="c-m">' + star(n) + more(n) + '</span></div>'
        }).join('') + '</div>'
    } else {
      H('dv-body').innerHTML = '<div class="dv-grid">' + folds.map(function (f) {
        var dOn = gdFav(f.id)
        return foldTile('data-fold="' + f.id + '"' + (f.drop ? ' draggable="true"' : ''), f.name, dv('nFiles')(fcount(f)), tileBtn('dv-star', 'data-gstar="' + f.id + '"', DV_STAR, dOn ? dv('unfav') : dv('fav'), dOn) + tileBtn('dv-more', 'data-fmore="' + f.id + '"', DOTS3, 'More'))
      }).join('') + list.map(function (m) {
        var n = mine.indexOf(m), k = dvKindOf(m), on2 = live(m), left = new Date(m.expires).getTime() - Date.now()
        var pic = on2 && m.cover ? '<img src="/og/' + esc(m.cover) + '.jpg" alt="" loading="lazy" data-gone>' : ''
        // the picture alone, the star and the menu on it (Alex, 6 Dec); the name and the rest are the tile's tooltip
        var tip = m.name + ' · ' + sz(m.size) + ' · ' + (m.deleted ? w('deleted') : on2 ? leftText(left) : w('expired'))
        return '<div class="dv-tile dv-tile2' + (on2 ? '' : ' off') + '" data-dn="' + n + '" role="button" tabindex="0" title="' + esc(tip) + '" aria-label="' + esc(m.name) + '" draggable="' + (on2 ? 'true' : 'false') + '">'
          + '<span class="dv-pic" style="--kc:' + KC[k] + '"' + (m.got ? ' data-gpic="' + esc(m.token) + '"' : '') + '>' + sv(DV_IC[k]) + pic + '<span class="dv-tacts">' + star(n) + more(n) + '</span></span></div>'
      }).join('') + '</div>'
    }
    // received photos and videos get their picture from the file itself
    var gl = list.filter(function (m) { return m.got && live(m) })
    if (gl.length) { Array.prototype.forEach.call($('dv-body').querySelectorAll('[data-gpic]'), function (el) { var f = gl.filter(function (x) { return x.token === el.dataset.gpic })[0]; if (f) gotPicIn(el, f) }); gotPictures(gl) }
    return true
  }
  // small menus: a filter's choices, or a file's actions
  var dvPopFor = null
  function dvPop(anchor, html, key, at) {
    var p = $('dv-pop')
    if (!p.hidden && dvPopFor === key && !at) { dvPopClose(); return }
    dvPopFor = key; dvPop.at = at || null; p.innerHTML = html; p.hidden = false
    var mid = html.indexOf('dv-ask') >= 0
    p.classList.toggle('mid', mid)
    if (mid) { p.style.left = p.style.top = ''; return }
    var r = at ? { left: at.x, right: at.x, top: at.y, bottom: at.y } : anchor.getBoundingClientRect(), pw2 = p.offsetWidth, ph = p.offsetHeight
    var x = Math.min(Math.max(8, r.right - pw2 > 8 && key.indexOf('more') === 0 ? r.right - pw2 : r.left), innerWidth - pw2 - 8)
    var y = r.bottom + 6 + ph > innerHeight - 8 ? Math.max(8, r.top - ph - 6) : r.bottom + 6
    p.style.left = x + 'px'; p.style.top = y + 'px'
  }
  function dvPopClose() { $('dv-pop').hidden = true; dvPopFor = null }
  function dvOpt(v, label, cur, dot) { return '<button type="button" data-opt="' + esc(v) + '"' + (v === cur ? ' class="on"' : '') + '>' + (dot ? '<i style="background:' + dot + '"></i>' : '') + '<span>' + esc(label) + '</span>' + (v === cur ? sv('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 'dv-tick') : '') + '</button>' }
  function chipMenu(b) {
    var k = b.dataset.chip, all = dvAll(), h = ''
    if (k === 'clear') { dvs.type = dvs.who = dvs.when = dvs.src = ''; paintMine(); return }
    if (k === 'type') h = dvOpt('', dv('any') === dv('any') ? (lang === 'el' ? 'Όλα' : 'All') : '', dvs.type) + ['video', 'image', 'audio', 'other'].filter(function (t) { return all.some(function (m) { return dvKindOf(m) === t }) }).map(function (t) { return dvOpt(t, KIND_LABEL(t), dvs.type, KC[t]) }).join('')
    if (k === 'who') {
      var ppl = {}; all.forEach(function (m) { (m.sentTo || []).forEach(function (e) { ppl[e] = (ppl[e] || 0) + 1 }) })
      h = dvOpt('', lang === 'el' ? 'Όλοι' : 'Everyone', dvs.who) + dvOpt('-', dv('linkOnly'), dvs.who) + Object.keys(ppl).sort(function (a, z) { return ppl[z] - ppl[a] }).map(function (e) { return dvOpt(e, e, dvs.who) }).join('')
    }
    if (k === 'when') h = ['', 'today', 'd7', 'd30', 'year'].map(function (v) { return dvOpt(v, v ? dv(v) : dv('any'), dvs.when) }).join('')
    if (k === 'src') { var ss = {}; all.forEach(function (m) { ss[where(m)] = 1 }); h = dvOpt('', lang === 'el' ? 'Όλες' : 'All', dvs.src) + Object.keys(ss).map(function (s) { return dvOpt(s, s, dvs.src) }).join('') }
    dvPop(b, '<div class="dv-menu" data-for="' + k + '">' + h + '</div>', 'chip-' + k)
  }
  function moreMenu(b, at) {
    var n = +b.dataset.more, m = mine[n]; if (!m) return
    var on2 = live(m) && m.token, row = function (a, ic, label, red) { return '<button type="button" data-act="' + a + '" data-n="' + n + '"' + (red ? ' class="red"' : '') + '>' + sv(ic) + '<span>' + esc(label) + '</span></button>' }
    var h = (on2 ? row('copy', '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', dv('copy'))
      + (m.source === 'link' ? row('again', '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>', dv('mailT')) : '')
      + row('fav', DV_STAR, isFav(m) ? dv('unfav') : dv('fav'))
      + row('move', DV_FOLD, dv('move'))
      + row('open', '<path d="M14 4h6v6M20 4l-9 9M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>', dv('open'))
      + (m.source === 'link' ? row('ren', '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>', dv('ren')) : '') : '')
      + (m.binned ? row('restore', '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>', 'Restore') : '')
      + row('det', '<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8h.01"/>', dv('det'))
      + (on2 && m.source === 'link' ? '<hr>' + row('del', '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>', dv('del'), true) : '')
      + (m.binned ? '<hr>' + row('del', '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>', 'Delete for good', true) : '')
    dvPop(b, '<div class="dv-menu">' + h + '</div>', 'more-' + n, at)
  }
  $('dv-exit').addEventListener('click', function () { dvPopClose(); go('send') })
  // on a phone, as Google Drive's app (Alex, 27 Nov): the places slide in from the left behind the menu sign in the
  // search, the sort is a small button beside the title, New transfer a round + at the foot
  var dvFab = document.createElement('button')
  dvFab.type = 'button'; dvFab.className = 'dv-fab'; dvFab.setAttribute('aria-label', 'New transfer')
  dvFab.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
  dvFab.addEventListener('click', function () {
    var r3 = function (k, ic, label) { return '<button type="button" data-uact="' + k + '">' + sv(ic) + '<span>' + esc(label) + '</span></button>' }
    dvPop(dvFab, '<div class="dv-menu">' + r3('up', '<path d="M12 16V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 14.5V17a2.5 2.5 0 0 0 2.5 2.5h11A2.5 2.5 0 0 0 20 17v-2.5"/>', dv('up')) + r3('fold', '<path d="M12 10v6M9 13h6"/>' + DV_FOLD, dv('newF')) + '</div>', 'fab')
  })
  document.body.appendChild(dvFab)
  function dvDrawer(on) { document.documentElement.classList.toggle('dv-drawer', !!on) }
  $('dv-menu').addEventListener('click', function () { dvDrawer(!document.documentElement.classList.contains('dv-drawer')) })
  $('dv-veil').addEventListener('click', function () { dvDrawer(false) })
  $('dv-nav').addEventListener('click', function () { dvDrawer(false) })
  $('dv-sortbtn').addEventListener('click', function () {
    var ar = dvs.dir > 0 ? '<path d="M12 19V5M6.5 10.5 12 5l5.5 5.5"/>' : '<path d="M12 5v14M6.5 13.5 12 19l5.5-5.5"/>'
    var opts = [['date', dv('sent')], ['name', dv('name')], ['size', dv('size')], ['exp', dv('exp')], ['dl', dv('dls')]]
    dvPop($('dv-sortbtn'), '<div class="dv-menu">' + opts.map(function (o) { return '<button type="button" data-srt="' + o[0] + '"' + (dvs.sort === o[0] ? ' class="on"' : '') + '><span>' + esc(o[1]) + '</span>' + (dvs.sort === o[0] ? sv(ar, 'dv-tick') : '') + '</button>' }).join('') + '</div>', 'sort')
  })
  // our own little label under the top row's signs, in place of the browser's grey tooltip (Alex, 6 Dec)
  $('dv').addEventListener('mouseover', function (e) { var b = e.target.closest && e.target.closest('.dv-top [title]'); if (b) { b.dataset.tip = b.title; b.removeAttribute('title') } })
  $('dv-kinds').addEventListener('click', function (e) { var b = e.target.closest('[data-kind]'); if (!b) return; dvs.type = dvs.type === b.dataset.kind ? '' : b.dataset.kind; paintMine() })
  $('dv-colsbtn').addEventListener('click', function () {
    var tk = '<path d="m5 12.5 4.5 4.5L19 7.5"/>'
    dvPop($('dv-colsbtn'), '<div class="dv-menu dv-colmenu">' + '<button type="button" data-col="access"' + (dvAcc() ? ' class="on"' : '') + '><span>' + esc(dv('access')) + '</span>' + (dvAcc() ? sv(tk, 'dv-tick') : '') + '</button>' + DV_COLS.map(function (c) { return '<button type="button" data-col="' + c[0] + '"' + (dvs.cols[c[0]] ? ' class="on"' : '') + '><span>' + esc(dv(c[1])) + '</span>' + (dvs.cols[c[0]] ? sv(tk, 'dv-tick') : '') + '</button>' }).join('') + '</div>', 'more-cols')
  })
  // every file behind what is in the bin (an upload of many is its files)
  function binPaths() { var out = []; dvAll().forEach(function (m) { if (live(m)) return; (m.files && m.files.length ? m.files : [m]).forEach(function (f) { if (f.path && f.path.indexOf('bundle:') !== 0) out.push(f.path) }) }); return out }
  // Empty bin: the button in the bin and the right click on Bin / Expired in the side list (Alex, 6 Dec)
  $('dv-v-bin').addEventListener('click', function () { emptyBinNow() })
  async function emptyBinNow() {
    var gone = binPaths()
    if (!gone.length || !await rtAsk(dv('binAsk')(gone.length))) return
    var b = $('dv-v-bin'); b.disabled = true
    var r2 = await sb.rpc('roar_transfer_empty_bin', { paths: gone })
    if (r2.error) { b.disabled = false; window.alert(r2.error.message); return }
    loadMine()
  }
  $('dv-new').addEventListener('click', function () { go('send') })
  $('dv-up').addEventListener('click', function () { $('dv-file').click() })
  $('dv-file').addEventListener('change', function (e) { var l = [].slice.call(e.target.files || []); e.target.value = ''; dvUpload(l) })
  $('dv-newf').addEventListener('click', function () { newFolder($('dv-newf')) })
  $('dv-nav').addEventListener('contextmenu', function (e) {
    // the side list's right click (Alex, 6 Dec): My files and Shared nothing at all, Received Copy Folder URL (your receive page)
    if (e.target.closest('[data-nav="all"], [data-nav="mailed"]')) { e.preventDefault(); return }
    var gb = e.target.closest('[data-nav="got"]')
    if (gb) { e.preventDefault(); var su = pro && pro.slug ? 'https://roartransfer.com/u/' + pro.slug : ''; dvPop(gb, '<div class="dv-menu"><button type="button" data-pcopy="' + esc(su) + '"' + (su ? '' : ' disabled') + '>' + sv('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>') + '<span>' + esc(lang === 'el' ? 'Αντιγραφή URL φακέλου' : 'Copy Folder URL') + '</span></button></div>', 'got-menu', { x: e.clientX, y: e.clientY }); return }
    var bn = e.target.closest('[data-nav="expired"]')
    if (bn) { e.preventDefault(); var none = !binPaths().length; dvPop(bn, '<div class="dv-menu"><button type="button" class="red" data-binempty' + (none ? ' disabled' : '') + '>' + sv('<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>') + '<span>' + esc(dv('binEmpty')) + '</span></button></div>', 'bin-menu', { x: e.clientX, y: e.clientY }); return }
  })
  $('dv-nav').addEventListener('contextmenu', function (e) { var b = e.target.closest('[data-fold]'); if (!b) return; e.preventDefault(); folderMenu(b, b.dataset.fold, { x: e.clientX, y: e.clientY }) })
  $('dv-body').addEventListener('contextmenu', function (e) {
    var f = e.target.closest('[data-fold]'); if (f) { e.preventDefault(); folderMenu(f, f.dataset.fold, { x: e.clientX, y: e.clientY }); return }
    var sfo2 = e.target.closest('[data-sp], [data-sf]'); if (sfo2) { e.preventDefault(); stuFoldMenu(sfo2, sfo2.dataset.sp ? 'sp:' + sfo2.dataset.sp : 'sf:' + sfo2.dataset.sf, { x: e.clientX, y: e.clientY }); return }
    var t = e.target.closest('[data-dn]'); if (!t) return
    e.preventDefault(); moreMenu({ dataset: { more: t.dataset.dn } }, { x: e.clientX, y: e.clientY })
  })
  // drag a file onto a place in the column (Alex, 6 Dec: "drag them wherever I want, but do it right"): onto Favorites it
  // gets its star (and keeps its folder), onto one of my folders it goes in, onto My files it comes out of its folder,
  // onto Bin / Expired its link stops (asked first). A small card of the file follows the pointer; the place under it
  // lights; on the drop it pops and a note says what happened. Files from the computer upload.
  var dragCard = null, EMPTY_IMG = new Image(); EMPTY_IMG.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
  var dragTok = null, dropOn = null, DROP = '[data-fold]:not([data-fold^="gd:"]), [data-nav="all"], [data-nav="expired"]'
  function dropLight(b) { if (dropOn === b) return; if (dropOn) dropOn.classList.remove('dv-drop'); dropOn = b; if (b) b.classList.add('dv-drop') }
  function dropNote(t) {
    var n = document.createElement('div'); n.className = 'dv-note'; n.textContent = t
    document.body.appendChild(n); setTimeout(function () { n.classList.add('out') }, 1700); setTimeout(function () { n.remove() }, 2000)
  }
  // ---- picking many files (Alex, 6 Dec: "with the mouse, select by dragging a box, take as many as I want and throw
  // them into a folder"): a box drawn from empty space picks every file it touches (Shift or Cmd keeps what was
  // picked); Cmd / Ctrl / Shift + click adds or takes one; Escape or a click on empty space lets go. Dragging any picked
  // file carries all of them. dvSel holds tokens, so a repaint keeps the picks (a MutationObserver marks them again).
  var dvSel = {}, selNav = null
  function selKeys() { return Object.keys(dvSel) }
  // what a tile stands for in the picks: a transfer's token, or 's:' and a Studio track's id
  var SELABLE = '[data-dn], [data-st], #dv-body [data-fold^="gd:"]'
  function selKey(el) { if (el.dataset.st) return 's:' + el.dataset.st; if (el.dataset.fold) return el.dataset.fold.indexOf('gd:') === 0 ? el.dataset.fold : ''; var m = mine && mine[+el.dataset.dn]; return m && m.token || '' }
  // picks belong to the place they were made in; a new place starts with none
  function selHere() { if (selNav !== dvs.nav) { dvSel = {}; selNav = dvs.nav } }
  function selMark() {
    selHere()
    Array.prototype.forEach.call($('dv-body').querySelectorAll(SELABLE), function (el) { var k = selKey(el); el.classList.toggle('dv-sel', !!(k && dvSel[k])) })
    var n = selKeys().length
    $('dv-body').classList.toggle('has-sel', n > 0)
    $('dv-selbar').classList.toggle('show', n > 0); if (n) $('dv-selc').textContent = n + ' selected'
    $('dv-selbar').querySelector('[data-sa="del"]').hidden = dvs.nav === 'studio'
    var rsb = $('dv-selbar').querySelector('[data-sa="restore"]'); if (rsb) rsb.hidden = !(n && selItems().some(function (m) { return m.binned }))
    if ($('dv-foot') && !$('dv-foot').hidden) { var fi = $('dv-finfo'); if (n) { fi.dataset.sel = '1'; fi.textContent = n + ' selected' } else if (fi.dataset.sel) { delete fi.dataset.sel; if (drive) paintMine() } }
  }
  function selClear() { if (!selKeys().length) return; dvSel = {}; selMark() }
  // a picked Received folder stands for every file of that drop
  function selItems() { return mine ? mine.filter(function (m) { return m.token && dvSel[m.token] || m.got && live(m) && dvSel['gd:' + m.drop] }) : [] }
  new MutationObserver(function () { if (selKeys().length || $('dv-body').classList.contains('has-sel')) selMark() }).observe($('dv-body'), { childList: true })
  // a click with Cmd / Ctrl / Shift picks or lets go of one file instead of opening it
  $('dv-body').addEventListener('click', function (e) {
    if (!(e.metaKey || e.ctrlKey || e.shiftKey)) return
    var t = e.target.closest(SELABLE); if (!t || e.target.closest('button:not([data-dn]), a')) return
    var sk = selKey(t); if (!sk) return
    e.preventDefault(); e.stopImmediatePropagation(); selHere()
    if (dvSel[sk]) delete dvSel[sk]; else dvSel[sk] = 1
    selMark()
  }, true)
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !document.querySelector('.rt-ask')) selClear() })
  // what the top row does with the picks (Alex, 6 Dec): Move (to a folder or out of it), Download, Delete
  async function selDelete() {
    var go = selItems(); if (!go.length) return
    var toBin = go.some(live); if (!await rtAsk(delAsk(go))) return
    var n = 0
    for (var i = 0; i < go.length; i++) { try { await stopOne(go[i]); n++ } catch (x) { window.alert(x.message); break } if (pv.m === go[i]) pvClose() }
    selClear(); loadMine(); if (n) dropNote(toBin ? (n === 1 ? 'Moved to Bin' : n + ' files moved to Bin') : (n === 1 ? 'Deleted for good' : n + ' files deleted for good'))
  }
  async function selDownload() {
    var list = selItems().filter(live); if (!list.length) return
    var hd = {}
    try { var s0 = (await sb.auth.getSession()).data.session; if (s0) hd.Authorization = 'Bearer ' + s0.access_token } catch (e) {}
    dropNote(list.length === 1 ? 'Downloading…' : 'Downloading ' + list.length + ' files…')
    for (var i = 0; i < list.length; i++) {
      try {
        var d = await fetch(URL_ + '/functions/v1/roar-transfer-get?t=' + encodeURIComponent(list[i].token), { headers: hd }).then(function (r) { return r.json() })
        d = await pcResolve(d)
        var fs = d && !d.error ? (d.files || [{ token: list[i].token, name: d.name, url: d.url }]) : []
        for (var j = 0; j < fs.length; j++) {
          if (!fs[j].url) continue
          var l = document.createElement('a'); l.href = dlUrl(fs[j]); l.download = fs[j].name || ''; document.body.appendChild(l); l.click(); l.remove()
          await new Promise(function (ok) { setTimeout(ok, 700) })
        }
      } catch (e) {}
    }
  }
  function selMoveMenu(anchor) {
    var list = selItems(); if (!list.length) return
    var h = dvF.list.filter(function (f) { return f.kind !== 'fav' }).map(function (f) { return '<button type="button" data-smv="' + f.id + '">' + sv(DV_FOLD) + '<span>' + esc(f.name) + '</span></button>' }).join('')
      + (list.some(function (m) { return dvFolderOf(m) }) ? '<hr><button type="button" data-smv="">' + sv(DV_FOLD) + '<span>' + esc(dv('files')) + '</span></button>' : '')
    if (!h) h = '<p class="dv-menu-none">No folders yet. Make one with New folder.</p>'
    dvPop(anchor, '<div class="dv-menu">' + h + '</div>', 'more-selmv')
  }
  // ---- the same for Studio's deliveries: picks are 's:<track id>'
  function stuSelIds() { return selKeys().filter(function (k) { return k.indexOf('s:') === 0 }).map(function (k) { return k.slice(2) }) }
  function stuFoldName(fid) { if (!fid) { var pr = stu.p.filter(function (x) { return x.id === dvs.sp })[0]; return pr ? pr.title || 'Untitled' : dv('stu') } var f = stu.f.filter(function (x) { return x.id === fid })[0]; return f ? f.name : 'the folder' }
  async function stuMove(ids, fid) {
    var go = ids.map(stuTrack).filter(function (t) { return t && (t.folder_id || null) !== fid && (!fid || stu.f.some(function (f) { return f.id === fid && f.project_id === t.project_id })) })
    if (!go.length) return
    var r = await sb.from('roarstudio_tracks').update({ folder_id: fid }).in('id', go.map(function (t) { return t.id }))
    if (r.error) { window.alert(r.error.message); return }
    go.forEach(function (t) { t.folder_id = fid })
    selClear(); paintMine()
    dropNote((go.length === 1 ? 'Moved to ' : go.length + ' files moved to ') + stuFoldName(fid))
  }
  function stuMoveMenu(anchor) {
    var ids = stuSelIds(), t0 = ids.length && stuTrack(ids[0]); if (!t0) return
    var pr = t0.project_id, cur = dvs.sf || null
    var depth = function (f) { var d = 0, x = f; while (x && x.parent_id) { d++; x = stu.f.filter(function (y) { return y.id === x.parent_id })[0] } return d }
    var h = '<button type="button" data-stmv=""' + (cur ? '' : ' disabled') + '>' + sv(DV_STU) + '<span>' + esc(stuFoldName(null)) + '</span></button>'
      + stu.f.filter(function (f) { return f.project_id === pr }).map(function (f) { return '<button type="button" data-stmv="' + f.id + '"' + (f.id === cur ? ' disabled' : '') + ' style="padding-left:' + (12 + 14 * depth(f)) + 'px">' + sv(DV_FOLD) + '<span>' + esc(f.name) + '</span></button>' }).join('')
    dvPop(anchor, '<div class="dv-menu">' + h + '</div>', 'more-stmv')
  }
  function stuFoldMenu(anchor, key, at) {
    var r = function (a, ic, label) { return '<button type="button" data-sfa="' + a + '" data-sk="' + key + '">' + sv(ic) + '<span>' + esc(label) + '</span></button>' }
    dvPop(anchor, '<div class="dv-menu">' + r('open', DV_FOLD, dv('openF')) + r('dl', '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4 17v1.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V17"/>', 'Download all') + '</div>', 'more-stf-' + key, at)
  }
  function stuFoldAct(a, key) {
    var kind = key.slice(0, 2), id = key.slice(3)
    if (a === 'open') { if (kind === 'sp') { dvs.sp = id; dvs.sf = '' } else dvs.sf = id; paintMine(); return }
    var ts = kind === 'sp' ? stu.t.filter(function (t) { return t.project_id === id }) : stuFolderTracks(id)
    selHere(); dvSel = {}; ts.forEach(function (t) { dvSel['s:' + t.id] = 1 }); stuSelDownload().then(selClear)
  }
  async function stuSelDownload() {
    var vs = stuSelIds().map(function (id) { return stu.v[id] }).filter(Boolean); if (!vs.length) return
    dropNote(vs.length === 1 ? 'Downloading…' : 'Downloading ' + vs.length + ' files…')
    for (var i = 0; i < vs.length; i++) {
      try { var d = await stuApi('url', { version: vs[i].id, download: true }); var l = document.createElement('a'); l.href = d.url; l.download = vs[i].file_name || ''; document.body.appendChild(l); l.click(); l.remove() } catch (e) {}
      await new Promise(function (ok) { setTimeout(ok, 700) })
    }
  }
  $('dv-selbar').addEventListener('click', function (e) {
    var b = e.target.closest('[data-sa]'); if (!b) return
    if (dvs.nav === 'studio') { if (b.dataset.sa === 'dl') stuSelDownload(); if (b.dataset.sa === 'move') stuMoveMenu(b); return }
    if (b.dataset.sa === 'restore') { var rl = selItems().filter(function (m) { return m.binned }); restoreMany(rl).then(function (n) { if (n) { selClear(); dropNote(rl.length === 1 ? 'Restored' : rl.length + ' files restored'); loadMine() } }); return }
    if (b.dataset.sa === 'del') selDelete()
    if (b.dataset.sa === 'dl') selDownload()
    if (b.dataset.sa === 'move') selMoveMenu(b)
  })
  // the box
  ;(function () {
    var box = null, x0 = 0, y0 = 0, base = null, moved = false
    var main = document.querySelector('.dv-main')
    main.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return
      if (e.target.closest('[data-dn], [data-st], [data-sp], [data-sf], button, a, input, select, textarea, label, .dv-top, .dv-foot, .dv-sugg, .dv-trow, .dv-chips, .dv-thead, [data-fold]')) return
      x0 = e.clientX; y0 = e.clientY; moved = false; selHere()
      base = e.shiftKey || e.metaKey || e.ctrlKey ? Object.assign({}, dvSel) : {}
      e.preventDefault()
      var move = function (ev) {
        var dx = ev.clientX - x0, dy = ev.clientY - y0
        if (!moved && Math.abs(dx) + Math.abs(dy) < 5) return
        if (!moved) { moved = true; box = document.createElement('div'); box.className = 'dv-lasso'; document.body.appendChild(box) }
        var l = Math.min(x0, ev.clientX), t = Math.min(y0, ev.clientY), r = Math.max(x0, ev.clientX), btm = Math.max(y0, ev.clientY)
        box.style.left = l + 'px'; box.style.top = t + 'px'; box.style.width = (r - l) + 'px'; box.style.height = (btm - t) + 'px'
        var next = Object.assign({}, base)
        Array.prototype.forEach.call($('dv-body').querySelectorAll(SELABLE), function (el) {
          var q = el.getBoundingClientRect(), k = selKey(el)
          if (k && q.left < r && q.right > l && q.top < btm && q.bottom > t) next[k] = 1
        })
        dvSel = next; selMark()
      }
      var up = function () {
        document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up)
        if (box) { box.classList.add('out'); var bx = box; setTimeout(function () { bx.remove() }, 180); box = null }
        if (!moved && !(e.shiftKey || e.metaKey || e.ctrlKey)) selClear()
      }
      document.addEventListener('mousemove', move); document.addEventListener('mouseup', up)
    })
  })()
  var dragStu = null, dragMany = false
  // the drag itself is ours, not the browser's (Safari kept showing its own see-through copy beside our card, Alex, 6 Dec)
  function dragBegin(e) {
    var st = e.target.closest('[data-st]')
    if (st) {
      var sk = 's:' + st.dataset.st
      if (!dvSel[sk]) selClear()
      dragStu = dvSel[sk] ? stuSelIds() : [st.dataset.st]
      var tr = stuTrack(st.dataset.st) || {}, v0 = stu.v[st.dataset.st], nn = dragStu.length > 1 ? dragStu.length : 0
      try {
        var g2 = document.createElement('div'); g2.className = 'dv-ghost' + (nn ? ' many' : '')
        g2.innerHTML = (v0 && v0.thumb ? '<img src="' + esc(v0.thumb) + '" alt="">' : '<span class="dv-gic">' + sv('<path d="M7 3.5h6.5L18 8v12.5H7z"/><path d="M13.5 3.5V8H18"/>') + '</span>') + '<b></b>' + (nn ? '<i>' + nn + '</i>' : '')
        g2.querySelector('b').textContent = nn ? nn + ' files' : tr.title || (v0 && v0.file_name) || 'file'
        g2.classList.add('dv-float'); g2.style.left = e.clientX + 'px'; g2.style.top = e.clientY + 'px'
        document.body.appendChild(g2); dragCard = g2
        requestAnimationFrame(function () { g2.classList.add('up') })
      } catch (x) {}
      Array.prototype.forEach.call($('dv-body').querySelectorAll(nn ? '.dv-sel' : '[data-st="' + st.dataset.st + '"]'), function (el) { el.classList.add('dv-lifted') })
      document.body.classList.add('dv-dragging')
      return
    }
    var gf = e.target.closest('#dv-body [data-fold^="gd:"]')
    if (gf) {
      if (!dvSel[gf.dataset.fold]) { selClear(); selHere(); dvSel[gf.dataset.fold] = 1; selMark() }
      var its = selItems(); if (!its.length) return false
      dragTok = mine.indexOf(its[0]); dragMany = true
      try {
        var g3 = document.createElement('div'); g3.className = 'dv-ghost' + (its.length > 1 ? ' many' : '')
        g3.innerHTML = '<span class="dv-gic">' + sv(DV_FOLD) + '</span><b></b>' + (its.length > 1 ? '<i>' + its.length + '</i>' : '')
        var nk = selKeys().length; g3.querySelector('b').textContent = nk > 1 ? nk + ' folders' : (its[0].from || 'Folder') + ' · ' + its.length + (its.length === 1 ? ' file' : ' files')
        g3.classList.add('dv-float'); g3.style.left = e.clientX + 'px'; g3.style.top = e.clientY + 'px'
        document.body.appendChild(g3); dragCard = g3
        requestAnimationFrame(function () { g3.classList.add('up') })
      } catch (x) {}
      Array.prototype.forEach.call($('dv-body').querySelectorAll('.dv-sel'), function (el) { el.classList.add('dv-lifted') })
      document.body.classList.add('dv-dragging')
      return
    }
    var t = e.target.closest('[data-dn]'); if (!t) return
    var m = mine[+t.dataset.dn]; if (!m) return
    // a file that is not picked: it alone (the picks let go); a picked one: all the picks
    if (!(m.token && dvSel[m.token])) { selClear() }
    dragTok = +t.dataset.dn
    var many = selItems().length > 1 ? selItems().length : 0
    try {
      var g = document.createElement('div'); g.className = 'dv-ghost' + (many ? ' many' : '')
      g.innerHTML = (thumbOf(m) || '<span class="dv-gic">' + sv('<path d="M7 3.5h6.5L18 8v12.5H7z"/><path d="M13.5 3.5V8H18"/>') + '</span>') + '<b></b>' + (many ? '<i>' + many + '</i>' : '')
      g.querySelector('b').textContent = many ? many + ' files' : m.name || 'file'
      // the browser's own picture is see-through and looks like a copy from another site (Alex, 6 Dec): it gets an empty
      // picture, and our card (solid, a red rim and glow, a slight tilt) follows the pointer instead
      // Safari takes a drag picture only from an element that is in the page (an Image held in memory is ignored and it
      // shows its own see-through copy of the tile, Alex, 6 Dec): a 1 px clear dot, in the page for this moment
      g.classList.add('dv-float'); g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px'
      document.body.appendChild(g); dragCard = g
      requestAnimationFrame(function () { g.classList.add('up') })
    } catch (x) {}
    // where they were, the files show they are lifted
    Array.prototype.forEach.call($('dv-body').querySelectorAll(many ? '.dv-sel' : '[data-dn="' + t.dataset.dn + '"]'), function (el) { el.classList.add('dv-lifted') })
    document.body.classList.add('dv-dragging')
   }
  function dragDone() {
    dragTok = null; dragStu = null; dragMany = false; dropLight(null); document.body.classList.remove('dv-dragging')
    Array.prototype.forEach.call(document.querySelectorAll('.dv-lifted'), function (el) { el.classList.remove('dv-lifted') })
    if (dragCard) { var c = dragCard; dragCard = null; c.classList.add('gone'); setTimeout(function () { c.remove() }, 220) }
  }
  $('dv-body').addEventListener('dragend', dragDone)
  document.addEventListener('dragover', function (e) { if (dragCard && (e.clientX || e.clientY)) { dragCard.style.left = e.clientX + 'px'; dragCard.style.top = e.clientY + 'px' } })
  // Studio: a track onto a folder of its project, or onto the back sign beside the title (one level up)
  var STU_DROP = '[data-sf], #dv-stu-up'
  ;['dv-body', 'dv-title'].forEach(function (id) {
    $(id).addEventListener('dragover', function (e) {
      if (!dragStu) return
      var b = e.target.closest(STU_DROP); dropLight(b); if (!b) return
      e.preventDefault(); e.stopImmediatePropagation(); try { e.dataTransfer.dropEffect = 'move' } catch (x) {}
    }, true)
    $(id).addEventListener('drop', function (e) {
      if (!dragStu) return
      var b = e.target.closest(STU_DROP); e.stopImmediatePropagation(); e.preventDefault(); dropStuOn(b)
    }, true)
  })
  function dropStuOn(b) {
      var ids = dragStu; dragDone(); if (!b || !ids) return
      b.classList.remove('dv-dropped'); void b.offsetWidth; b.classList.add('dv-dropped'); setTimeout(function () { b.classList.remove('dv-dropped') }, 600)
      var to = b.dataset.sf || null
      if (!b.dataset.sf) { var cf = stu.f.filter(function (f) { return f.id === dvs.sf })[0]; to = cf ? cf.parent_id || null : null }
      stuMove(ids, to)
  }
  ;['dv-nav', 'dv-body'].forEach(function (id) {
    $(id).addEventListener('dragover', function (e) {
      if (dragTok == null) { if (e.dataTransfer && [].indexOf.call(e.dataTransfer.types || [], 'Files') >= 0) { e.preventDefault(); e.stopPropagation() } return }
      var b = e.target.closest(DROP)
      dropLight(b); if (!b) return
      e.preventDefault(); try { e.dataTransfer.dropEffect = 'move' } catch (x) {}
    })
    $(id).addEventListener('dragleave', function (e) { if (dropOn && !(e.relatedTarget && dropOn.contains(e.relatedTarget)) && e.target.closest(DROP) === dropOn) dropLight(null) })
    $(id).addEventListener('drop', async function (e) {
      if (dragTok == null) { if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) { e.preventDefault(); e.stopPropagation(); dvUpload(dropped(e.dataTransfer)) } return }
      var b = e.target.closest(DROP); if (!b) return
      e.preventDefault(); dropMineOn(b)
    })
  })
  async function dropMineOn(b) {
      var m0 = mine[dragTok], many0 = dragMany; dragDone(); if (!m0 || !b) return
      var list = many0 || (m0.token && dvSel[m0.token]) ? selItems() : [m0]
      b.classList.remove('dv-dropped'); void b.offsetWidth; b.classList.add('dv-dropped'); setTimeout(function () { b.classList.remove('dv-dropped') }, 600)
      var fv = dvFav(), fid = b.dataset.fold || '', n = 0, one = list.length === 1
      if (fid.indexOf('gd:') === 0) return
      if (b.dataset.nav === 'expired') {
        var go = list.filter(live); if (!go.length) return
        if (!await rtAsk(delAsk(go))) return
        for (var i = 0; i < go.length; i++) { try { await stopOne(go[i]); n++ } catch (x) { window.alert(x.message); break } if (pv.m === go[i]) pvClose() }
        selClear(); loadMine(); if (n) dropNote(one ? 'Moved to Bin' : n + ' files moved to Bin')
        return
      }
      if (fv && fid === fv.id) {
        for (var j = 0; j < list.length; j++) if (!isFav(list[j])) { await favToggle(list[j]); n++ }
        if (n) dropNote(one ? 'Added to Favorites' : n + ' files added to Favorites')
        return
      }
      if (b.dataset.nav === 'all') {
        for (var k = 0; k < list.length; k++) if (dvFolderOf(list[k])) { await dvMove(list[k], null); n++ }
        if (n) dropNote(one ? 'Taken out of the folder' : n + ' files taken out of their folders')
        return
      }
      if (fid) {
        for (var q = 0; q < list.length; q++) if (dvFolderOf(list[q]) !== fid) { await dvMove(list[q], fid); n++ }
        var f = dvFolder(fid); if (n) dropNote((one ? 'Moved to ' : n + ' files moved to ') + (f ? f.name : 'the folder'))
      }
  }
  // press on a file, a delivery or a Received folder, move 6 px: our card follows the pointer, the place under it lights,
  // letting go there does what a drop does; the click that ends a drag opens nothing
  $('dv-body').addEventListener('dragstart', function (e) { if (e.target.closest(SELABLE)) e.preventDefault() })
  var dragEnded = 0
  document.addEventListener('click', function (e) { if (Date.now() - dragEnded < 300) { e.preventDefault(); e.stopImmediatePropagation() } }, true)
  $('dv-body').addEventListener('mousedown', function (e) {
    if (e.button !== 0 || e.target.closest('button, a, input, select, textarea')) return
    var el = e.target.closest('[data-dn][draggable="true"], [data-st], #dv-body [data-fold^="gd:"]'); if (!el) return
    e.preventDefault()
    var x0 = e.clientX, y0 = e.clientY, on = false
    var at = function (ev) {
      var u = document.elementFromPoint(ev.clientX, ev.clientY); if (!u) return null
      if (dragStu) { var bs = u.closest(STU_DROP); return bs && (bs.closest('#dv-body') || bs.closest('#dv-title')) ? bs : null }
      var bm = u.closest(DROP); return bm && (bm.closest('#dv-body') || bm.closest('#dv-nav')) ? bm : null
    }
    var move = function (ev) {
      if (!on) { if (Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 6) return; on = true; if (dragBegin({ target: e.target, clientX: ev.clientX, clientY: ev.clientY }) === false || (dragTok == null && !dragStu)) { on = false; stop(); return } }
      if (dragCard) { dragCard.style.left = ev.clientX + 'px'; dragCard.style.top = ev.clientY + 'px' }
      dropLight(at(ev))
    }
    var stop = function () { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up) }
    var up = function (ev) {
      stop(); if (!on) return
      dragEnded = Date.now()
      var b = at(ev)
      if (dragStu) dropStuOn(b); else if (b) dropMineOn(b); else dragDone()
    }
    document.addEventListener('mousemove', move); document.addEventListener('mouseup', up)
  })
  $('dv-q').addEventListener('input', paintMine)
  $('dv-sugg').addEventListener('click', function (e) { var b = e.target.closest('[data-sugg]'); if (!b) return; $('dv-q').value = b.dataset.sugg; paintMine() })
  $('dv-nav').addEventListener('click', function (e) { var b = e.target.closest('[data-nav]'); if (!b) return; dvs.nav = b.dataset.nav; dvs.sp = dvs.sf = ''; if (dvs.nav === 'studio') loadStudio(true); paintMine() })
  $('dv-title').addEventListener('click', function (e) { if (e.target.closest('#dv-stu-up')) stuUp(); if (e.target.closest('#dv-gd-up')) { dvs.nav = 'got'; paintMine() } })
  $('dv-views').addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (!b) return; dvs.view = b.dataset.v; dvKeep(); paintMine() })
  $('dv-chips').addEventListener('click', function (e) { var b = e.target.closest('[data-chip]'); if (b) chipMenu(b) })
  $('dv-body').addEventListener('click', function (e) {
    var s = e.target.closest('[data-sort]'); if (s) { var k = s.dataset.sort; if (dvs.sort === k) dvs.dir = -dvs.dir; else { dvs.sort = k; dvs.dir = k === 'name' ? 1 : -1 } dvKeep(); paintMine(); return }
    var gst = e.target.closest('[data-gstar]'); if (gst) { gdFavToggle(gst.dataset.gstar); return }
    var stm2 = e.target.closest('[data-stmore]'); if (stm2) { stuFoldMenu(stm2, stm2.dataset.stmore); return }
    var st = e.target.closest('[data-star]'); if (st) { favToggle(mine[+st.dataset.star]); return }
    var mo = e.target.closest('[data-more]'); if (mo) { moreMenu(mo); return }
    var sp = e.target.closest('[data-sp]'); if (sp) { dvs.sp = sp.dataset.sp; dvs.sf = ''; paintMine(); return }
    var sfo = e.target.closest('[data-sf]'); if (sfo) { dvs.sf = sfo.dataset.sf; paintMine(); return }
    var svv = e.target.closest('[data-sv]'); if (svv) { stuPreview(svv.dataset.sv); return }
    var fm = e.target.closest('[data-fmore]'); if (fm) { folderMenu(fm, fm.dataset.fmore); return }
    var fo = e.target.closest('[data-fold]'); if (fo) { dvs.nav = 'f:' + fo.dataset.fold; paintMine(); return }
    var t = e.target.closest('[data-dn]'); if (t) dvPreview(+t.dataset.dn)
  })
  $('dv-body').addEventListener('keydown', function (e) { if (e.key !== 'Enter' && e.key !== ' ') return; var t = e.target.closest('[data-dn]'); if (t && e.target === t) { e.preventDefault(); dvPreview(+t.dataset.dn) } })
  // the round chain grows into a pill that copies at once (Alex, 6 Dec): a folder's URL in a folder, your receive page's in Received
  function flinkSet(kind) {
    var b = $('dv-flink'); b.hidden = false
    if (kind !== b.dataset.kind) { b.dataset.kind = kind; b.classList.remove('done') }
    b.classList.toggle('show', !!kind); b.tabIndex = kind ? 0 : -1
    // a folder or Favorites: the round chain alone, as before (Alex, 6 Dec); Received: the Copy URL pill
    var t = kind === 'page' ? 'Copy URL' : 'Get link'
    b.classList.toggle('round', kind !== 'page')
    if (!b.classList.contains('done')) b.querySelector('.fl-t').textContent = t
    b.ariaLabel = t; b.removeAttribute('title')
    if (kind === 'page') delete b.dataset.tip; else b.dataset.tip = t
  }
  async function flinkCopy(u) {
    var b = $('dv-flink')
    if (!(await copyNow(u))) return false
    b.classList.add('done'); b.querySelector('.fl-t').textContent = 'Copied'
    clearTimeout(flinkCopy.t); flinkCopy.t = setTimeout(function () { b.classList.remove('done'); flinkSet(b.dataset.kind) }, 1600)
    return true
  }
  $('dv-flink').addEventListener('click', async function () {
    var b = $('dv-flink')
    if (b.dataset.kind === 'page' && pro && pro.slug) { flinkCopy('https://roartransfer.com/u/' + pro.slug); return }
    if (dvs.nav.indexOf('f:') !== 0) return
    var id = dvs.nav.slice(2), f = dvFolder(id); if (!f) return
    // a folder (Favorites too): the window with its link, Share and Copy, as before (Alex, 6 Dec)
    folderLink(b, id)
  })
  $('dv-pop').addEventListener('click', async function (e) {
    var sfa = e.target.closest('[data-sfa]'); if (sfa) { dvPopClose(); stuFoldAct(sfa.dataset.sfa, sfa.dataset.sk); return }
    var stm = e.target.closest('[data-stmv]')
    if (stm) { dvPopClose(); stuMove(stuSelIds(), stm.dataset.stmv || null); return }
    var smv = e.target.closest('[data-smv]')
    if (smv) {
      var to = smv.dataset.smv || null, list = selItems(), n = 0; dvPopClose()
      for (var i = 0; i < list.length; i++) if (dvFolderOf(list[i]) !== to) { await dvMove(list[i], to); n++ }
      var tf = to ? dvFolder(to) : null
      if (n) dropNote((n === 1 ? 'Moved to ' : n + ' files moved to ') + (tf ? tf.name : dv('files')))
      return
    }
    var co = e.target.closest('[data-col]')
    if (co) { var ck = co.dataset.col; dvs.cols[ck] = ck === 'access' ? !dvAcc() : !dvs.cols[ck]; if (dvs.view !== 'list') dvs.view = 'list'; dvKeep(); dvPopClose(); paintMine(); $('dv-colsbtn').click(); return }
    var so = e.target.closest('[data-srt]')
    if (so) { var k2 = so.dataset.srt; if (dvs.sort === k2) dvs.dir = -dvs.dir; else { dvs.sort = k2; dvs.dir = k2 === 'name' ? 1 : -1 } dvKeep(); dvPopClose(); paintMine(); return }
    var o = e.target.closest('[data-opt]')
    if (o) { var k = o.parentNode.dataset.for; dvs[k] = o.dataset.opt; dvPopClose(); paintMine(); return }
    if (e.target.closest('[data-binempty]')) { dvPopClose(); emptyBinNow(); return }
    var pc = e.target.closest('[data-pcopy]'); if (pc) { if (pc.dataset.pcopy && await copyNow(pc.dataset.pcopy)) { pc.querySelector('span').textContent = lang === 'el' ? 'Αντιγράφηκε' : 'Copied'; setTimeout(dvPopClose, 900) } return }
    var lc = e.target.closest('[data-lcopy]'); if (lc) { var lsp = lc.querySelector('span'); if (await copyNow(lc.dataset.lcopy)) { lsp.textContent = dv('copied') || 'Copied'; lc.classList.add('ok'); setTimeout(function () { lsp.textContent = dv('copy'); lc.classList.remove('ok') }, 1600) } else { var li = $('dv-link-in'); if (li) li.select() } return }
    var ls = e.target.closest('[data-lshare]'); if (ls) { try { await navigator.share({ url: ls.dataset.lshare }) } catch (x) {} return }
    var ask = e.target.closest('[data-ask]'); if (ask) { if (ask.dataset.ask === 'ok') dvAskDone(); else dvPopClose(); return }
    if (e.target.closest('.dv-ask')) return
    var fa = e.target.closest('[data-fact]'); if (fa) { var fid = fa.dataset.fid, anc = $('dv-title'); dvPopClose(); folderAct(fa.dataset.fact, fid, anc); return }
    var mv = e.target.closest('[data-mv]'); if (mv) { var mm = mine[+mv.dataset.n]; dvPopClose(); dvMove(mm, mv.dataset.mv || null); return }
    var mvn = e.target.closest('[data-mvnew]'); if (mvn) {
      var mn = mine[+mvn.dataset.mvnew], at0 = dvPop.at
      dvPopClose()
      dvAsk($('dv-title'), dv('newF'), '', async function (name) {
        var r = await sb.from('roar_transfer_folders').insert({ owner: user.id, name: name }).select('id, name, created_at').single()
        if (r.error) { window.alert(r.error.message); return }
        dvF.list.push(r.data); dvF.list.sort(function (a, b) { return a.name.localeCompare(b.name, loc()) })
        dvMove(mn, r.data.id)
      }, 'newf2')
      return
    }
    var ua = e.target.closest('[data-uact]'); if (ua) { var k3 = ua.dataset.uact, fab = $('dv-fabx') || document.querySelector('.dv-fab'); dvPopClose(); if (k3 === 'up') $('dv-file').click(); else if (k3 === 'new') go('send'); else newFolder(fab); return }
    var a = e.target.closest('[data-act]'); if (!a) return
    if (a.dataset.act === 'move') { moveMenu(a.closest('.dv-menu') || a, +a.dataset.n); return }
    var m = mine[+a.dataset.n], at1 = dvPop.at; dvPopClose(); if (!m) return
    if (a.dataset.act === 'ren') { renameFile($('dv-title'), m); return }
    if (a.dataset.act === 'fav') { favToggle(m); return }
    if (a.dataset.act === 'open') window.open(PAGE + m.token, '_blank', 'noopener')
    if (a.dataset.act === 'copy') { try { await copyNow(PAGE + m.token) } catch (x) {} }
    if (a.dataset.act === 'det') lmOpen(+a.dataset.n)
    if (a.dataset.act === 'again') { lmOpen(+a.dataset.n); setTimeout(function () { var f = $('lm-mail-to'); if (f) { f.focus(); f.scrollIntoView({ block: 'center', behavior: 'smooth' }) } }, 60) }
    if (a.dataset.act === 'restore') { if (await restoreMany([m])) { dropNote('Restored'); loadMine() } return }
    if (a.dataset.act === 'del') {
      if (!await rtAsk(delAsk([m]))) return
      try { await stopOne(m) } catch (x) { window.alert(x.message); return }
      if (pv.m === m) pvClose()
      loadMine()
    }
  })
  document.addEventListener('click', function (e) { if (!$('dv-pop').hidden && e.target === $('dv-pop')) { dvPopClose(); return } if (!$('dv-pop').hidden && e.target.isConnected && !e.target.closest('#dv-flink, #dv-selbar, .dv-pv-acts, #dv-pop, [data-chip], [data-more], [data-fmore], #dv-sortbtn, #dv-colsbtn, #dv-newf, .dv-fab')) dvPopClose() })
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') dvPopClose() })
  window.addEventListener('resize', dvPopClose)
  $('dv').addEventListener('scroll', dvPopClose, true)
  // ---- DriveMode as a real drive (Alex, 30 Nov): Upload, New Transfer, New Folder at the top of the column; folders
  // (one level, roar_transfer_folders / roar_transfer_folder_items, supabase/transfer-folders.sql in roarme) in the
  // column; Upload puts files up quietly (each its own link, kept 30 days), a right click on a file gives its link,
  // email, folder, name. ----
  var dvF = { list: [], of: {}, fav: {} }, favMade = false
  async function loadFolders() {
    if (!user) return
    if (!favMade) { favMade = true; try { await sb.rpc('roar_transfer_folders_init') } catch (e) {} }
    Promise.all([sb.from('roar_transfer_folders').select('id, name, created_at, kind, share_token').order('name'), sb.from('roar_transfer_folder_items').select('token, folder')]).then(function (rs) {
      if (rs[0].error || rs[1].error) return
      dvF.list = (rs[0].data || []).sort(function (a, b) { return (a.kind === 'fav' ? 0 : 1) - (b.kind === 'fav' ? 0 : 1) || a.name.localeCompare(b.name, loc()) })
      dvF.of = {}; dvF.fav = {}
      var fv = dvFav()
      ;(rs[1].data || []).forEach(function (x) { if (fv && x.folder === fv.id) dvF.fav[x.token] = 1; else dvF.of[x.token] = x.folder })
      if (drive) paintMine()
    })
  }
  function dvFolderOf(m) { var f = m && m.token && dvF.of[m.token]; return f && dvF.list.some(function (x) { return x.id === f && x.kind !== 'fav' }) ? f : null }
  function dvFolder(id) { return dvF.list.filter(function (x) { return x.id === id })[0] || null }
  async function dvMove(m, id) {
    if (!m || !m.token) return
    var fv = dvFav(), q = sb.from('roar_transfer_folder_items').delete().eq('token', m.token)
    var r = await (fv ? q.neq('folder', fv.id) : q)
    if (!r.error && id) r = await sb.from('roar_transfer_folder_items').upsert({ owner: user.id, token: m.token, folder: id })
    if (r.error) { window.alert(r.error.message); return }
    if (id) dvF.of[m.token] = id; else delete dvF.of[m.token]
    paintMine()
  }
  // a small window in the menu's place with one field (a folder's or a file's name)
  function dvAsk(anchor, title, val, ok, key) {
    dvPop(anchor, '<div class="dv-menu dv-ask"><b>' + esc(title) + '</b><input class="in" id="dv-ask-in" maxlength="80" autocomplete="off" value="' + esc(val || '') + '"><div class="dv-ask-row"><button type="button" class="pill sm" data-ask="no">' + esc(dv('cancel')) + '</button><button type="button" class="pill sm main" data-ask="ok">' + esc(dv('saveT')) + '</button></div></div>', key || 'ask')
    var inp = $('dv-ask-in'); setTimeout(function () { inp.focus(); inp.select() }, 30)
    dvAsk.ok = ok
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); dvAskDone() } })
  }
  async function dvAskDone() {
    var v = ($('dv-ask-in') || {}).value; v = (v || '').trim(); if (!v) return
    var ok = dvAsk.ok; dvPopClose(); if (ok) await ok(v)
  }
  function newFolder(anchor) {
    dvAsk(anchor, dv('newF'), '', async function (name) {
      var r = await sb.from('roar_transfer_folders').insert({ owner: user.id, name: name }).select('id, name, created_at').single()
      if (r.error) { window.alert(r.error.message); return }
      dvF.list.push(r.data); dvF.list.sort(function (a, b) { return (a.kind === 'fav' ? 0 : 1) - (b.kind === 'fav' ? 0 : 1) || a.name.localeCompare(b.name, loc()) })
      paintMine()
    }, 'newf')
  }
  function folderMenu(anchor, id, at) {
    if (id.indexOf('gd:') === 0) {
      var gr = function (a, ic, label, red) { return '<button type="button" data-fact="' + a + '" data-fid="' + id + '"' + (red ? ' class="red"' : '') + '>' + sv(ic) + '<span>' + esc(label) + '</span></button>' }
      dvPop(anchor, '<div class="dv-menu">' + gr('gdl', '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4 17v1.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V17"/>', 'Download all') + '<hr>' + gr('gdel', '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>', 'Delete folder', true) + '</div>', 'fold-' + id, at)
      return
    }
    var f = dvFolder(id); if (!f) return
    var row = function (a, ic, label, red) { return '<button type="button" data-fact="' + a + '" data-fid="' + id + '"' + (red ? ' class="red"' : '') + '>' + sv(ic) + '<span>' + esc(label) + '</span></button>' }
    dvPop(anchor, '<div class="dv-menu">' + row('link', '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', dv('linkT'))
      + (f.kind === 'fav' ? '' : row('ren', '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>', dv('ren')) + '<hr>' + row('del', '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>', dv('delF'), true)) + '</div>', 'fold-' + id, at)
  }
  async function folderAct(a, id, anchor) {
    if (id.indexOf('gd:') === 0) {
      if (a === 'open') { dvs.nav = 'f:' + id; paintMine(); return }
      selHere(); dvSel = {}; dvSel[id] = 1
      if (a === 'gdl') { await selDownload(); selClear(); return }
      if (a === 'gdel') { var go = selItems(); var who = go[0] ? go[0].from : ''; if (!go.length || !await rtAsk('Move the folder from ' + who + ' with its ' + (go.length === 1 ? 'file' : go.length + ' files') + ' to the Bin? You can restore it from the Bin for 30 days.')) { selClear(); return }
        var n = 0; for (var i = 0; i < go.length; i++) { try { await stopOne(go[i]); n++ } catch (x) { window.alert(x.message); break } }
        selClear(); loadMine(); if (n) dropNote('Moved to Bin') }
      return
    }
    var f = dvFolder(id); if (!f) return
    if (a === 'open') { dvs.nav = 'f:' + id; paintMine(); return }
    if (a === 'link') { folderLink(anchor, id); return }
    if (f.kind === 'fav') return
    if (a === 'ren') {
      dvAsk(anchor, dv('ren'), f.name, async function (name) {
        var r = await sb.from('roar_transfer_folders').update({ name: name }).eq('id', id)
        if (r.error) { window.alert(r.error.message); return }
        f.name = name; paintMine()
      }, 'renf')
      return
    }
    if (a === 'del') {
      if (!await rtAsk(dv('delFAsk')(f.name))) return
      var r = await sb.from('roar_transfer_folders').delete().eq('id', id)
      if (r.error) { window.alert(r.error.message); return }
      dvF.list = dvF.list.filter(function (x) { return x.id !== id })
      Object.keys(dvF.of).forEach(function (t) { if (dvF.of[t] === id) delete dvF.of[t] })
      if (dvs.nav === 'f:' + id) dvs.nav = 'all'
      paintMine()
    }
  }
  // Rename: the upload's title (what its page shows)
  function renameFile(anchor, m) {
    dvAsk(anchor, dv('ren'), m.name, async function (name) {
      var r = await sb.rpc('roar_transfer_rename', { t: m.cover || m.token, n: name })
      if (r.error) { window.alert(r.error.message); return }
      loadMine()
    }, 'renm')
  }
  // Move to folder: the folders as a second small menu
  function moveMenu(anchor, n) {
    var m = mine[n]; if (!m) return
    var cur = dvFolderOf(m)
    var h = dvF.list.filter(function (f) { return f.kind !== 'fav' }).map(function (f) { return '<button type="button" data-mv="' + f.id + '" data-n="' + n + '"' + (cur === f.id ? ' class="on"' : '') + '>' + sv(DV_FOLD) + '<span>' + esc(f.name) + '</span>' + (cur === f.id ? sv('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 'dv-tick') : '') + '</button>' }).join('')
      + (cur ? '<hr><button type="button" data-mv="" data-n="' + n + '">' + sv('<path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h3.6l2 2H18a2.5 2.5 0 0 1 2.5 2.5V17A2.5 2.5 0 0 1 18 19.5H6A2.5 2.5 0 0 1 3.5 17z"/>') + '<span>' + esc(dv('files')) + '</span></button>' : '')
      + '<hr><button type="button" data-mvnew="' + n + '">' + sv('<path d="M12 9v8M8 13h8"/>' + DV_FOLD) + '<span>' + esc(dv('newF')) + '</span></button>'
    var rr = anchor.getBoundingClientRect()
    dvPop(anchor, '<div class="dv-menu">' + h + '</div>', 'move-' + n, dvPop.at || { x: rr.left, y: rr.top })
  }

  // ---- Favorites and a folder's link (Alex, 30 Nov): every account has Favorites (made by roar_transfer_folders_init,
  // it cannot be renamed or deleted); a file can be in Favorites and in one folder. A folder's Get link gives one link
  // (roar_transfer_folder_share) that always shows what is in the folder now. ----
  function dvFav() { return dvF.list.filter(function (x) { return x.kind === 'fav' })[0] || null }
  function gdItems(id) { var d = id.slice(3); return (mine || []).filter(function (m) { return m.got && live(m) && m.drop === d }) }
  function gdFav(id) { var l = gdItems(id); return l.length > 0 && l.every(isFav) }
  async function gdFavToggle(id) {
    var l = gdItems(id), on = !gdFav(id)
    for (var i = 0; i < l.length; i++) if (isFav(l[i]) !== on) await favToggle(l[i])
    dropNote(on ? 'Added to Favorites' : 'Taken out of Favorites')
  }
  function isFav(m) { var f = dvFav(); return !!(f && m && m.token && dvF.fav[m.token]) }
  async function favToggle(m) {
    var f = dvFav(); if (!f || !m || !m.token) return
    var on = !dvF.fav[m.token]
    var r = on ? await sb.from('roar_transfer_folder_items').upsert({ owner: user.id, token: m.token, folder: f.id }) : await sb.from('roar_transfer_folder_items').delete().eq('token', m.token).eq('folder', f.id)
    if (r.error) { window.alert(r.error.message); return }
    if (on) dvF.fav[m.token] = 1; else delete dvF.fav[m.token]
    paintMine()
    if (pv.m === m) { var fb = pvEl.querySelector('[data-pv="fav"]'); if (fb) { fb.classList.toggle('on', on); fb.title = fb.ariaLabel = on ? dv('unfav') : dv('fav') } }
  }
  async function folderLink(anchor, id) {
    var f = dvFolder(id); if (!f) return
    var r = await sb.rpc('roar_transfer_folder_share', { f: id })
    if (r.error) { window.alert(r.error.message); return }
    f.share_token = r.data
    var u = PAGE + r.data
    dvPop(anchor, '<div class="dv-menu dv-ask"><b>' + esc(dv('linkF')(f.name)) + '</b><input class="in" id="dv-link-in" readonly value="' + esc(u) + '"><small class="dv-ask-note">' + esc(dv('linkFNote')) + '</small><div class="dv-ask-row">'
      + (navigator.share ? '<button type="button" class="pill sm" data-lshare="' + esc(u) + '">' + esc(dv('shareT')) + '</button>' : '')
      + '<button type="button" class="pill sm main" data-lcopy="' + esc(u) + '"><span>' + esc(dv('copy')) + '</span></button></div></div>', 'flink-' + id)
    setTimeout(function () { var i = $('dv-link-in'); if (i) i.select() }, 30)
  }

  // ---- the preview (Alex, 30 Nov: "in Drive the file previews at once: video, photo, sound, a player, and under it
  // the buttons, more minimal"): a tap on a file opens it big; a sound gets the download page's own player ----
  var pv = { m: null, files: [], i: 0, d: null }
  var pvEl = document.createElement('div'); pvEl.className = 'dv-pv'; pvEl.hidden = true
  document.body.appendChild(pvEl)
  var audHome = null
  function pvClose() {
    if (pvEl.hidden) return
    try { audStop() } catch (e) {}
    var a = $('get-aud'); if (audHome && a && a.parentNode !== audHome.p) audHome.p.insertBefore(a, audHome.n)
    if (lmInline) lmClose()
    pvEl.hidden = true; pvEl.innerHTML = ''; pv = { m: null, stu: null, files: [], i: 0, d: null }
    document.documentElement.classList.remove('dv-pv-on')
  }
  async function dvPreview(n) {
    var m = mine[n]; if (!m) return
    if (!live(m) || !m.token) { lmOpen(n); return }
    pv = { m: m, n: n, files: [], i: 0, d: 'wait' }
    pvEl.hidden = false; document.documentElement.classList.add('dv-pv-on'); pvPaint()
    // what My transfers showed for a file (its link, email, who it went to, downloads, expiry, password, Locked until paid, Stop)
    // stands in one frame under the picture (Alex, 4 Dec: "the video clean, with no frame; everything else in one frame under it, as wide")
    lmOpen(n, true)
    var hd = {}
    try { var s0 = (await sb.auth.getSession()).data.session; if (s0) hd.Authorization = 'Bearer ' + s0.access_token } catch (e) {}
    try {
      var d = await fetch(URL_ + '/functions/v1/roar-transfer-get?t=' + encodeURIComponent(m.token), { headers: hd }).then(function (r) { return r.json() })
      d = await pcResolve(d)
      if (pv.m !== m) return
      pv.d = d
      pv.files = d && !d.error ? (d.files || [{ token: m.token, name: d.name, size: d.size, type: d.type, url: d.url, view: d.view }]) : []
    } catch (e) { if (pv.m === m) pv.d = { error: 'offline' } }
    pvPaint()
    coverLater(m, pv.files[0])
  }
  // a link pasted in a chat shows a frame of its video or its picture (Alex, 5 Dec: "why no picture from the video");
  // links whose picture was not made while they went up get it here, from the file in R2, the first time it is opened
  var coverTried = {}
  async function coverLater(m, f) {
    var t = m && (m.cover || m.token)
    if (!t || coverTried[t] || !f || !f.view || !/^(video|image)\//.test(f.type || '')) return
    coverTried[t] = 1
    try {
      var meta = await fetch(URL_ + '/functions/v1/roar-transfer-get?meta=1&t=' + encodeURIComponent(t)).then(function (r) { return r.json() })
      if (!meta || (meta.cover && !meta.coverUrl) || meta.locked || meta.gone) return
      var pic = await makeCover([{ url0: f.view, type: f.type }])
      if (!pic) return
      var s0 = (await sb.auth.getSession()).data.session; if (!s0) return
      await fetch(URL_ + '/functions/v1/roartransfer-cover', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json', Authorization: 'Bearer ' + s0.access_token }, body: JSON.stringify({ token: t, cover: pic }) })
    } catch (e) {}
  }
  function pvKind(f) { var t = f.type || ''; return /^video\//.test(t) ? 'video' : /^image\//.test(t) ? 'image' : /^audio\//.test(t) || AUD_EXT.test(f.name || '') ? 'audio' : 'other' }
  function pvPaint() {
    var m = pv.m; if (!m) return
    var lc = $('lm-card'); if (lc && pvEl.contains(lc)) $('lm').appendChild(lc)
    try { audStop() } catch (e) {}
    var a0 = $('get-aud'); if (audHome && a0 && a0.parentNode !== audHome.p) audHome.p.insertBefore(a0, audHome.n)
    var f = pv.files[pv.i], k = f ? pvKind(f) : 'other', stage = ''
    if (pv.d === 'wait') stage = '<span class="wait"></span>'
    else if (!f) stage = '<p class="dv-pv-none">' + sv(DV_IC.other) + '<span>' + esc(pv.d && pv.d.error === 'offline' ? w('offline') : dv('noPv')) + '</span></p>'
    else if (k === 'image' && f.view) stage = '<img src="' + esc(f.view) + '" alt="">'
    else if (k === 'video' && f.view) stage = '<video src="' + esc(f.view) + '" controls playsinline autoplay preload="auto"></video>'
    else if (k === 'audio' && f.view) stage = '<div class="dv-pv-aud" id="dv-pv-aud"></div>'
    else stage = '<p class="dv-pv-none">' + sv(DV_IC[k] || DV_IC.other) + '<span>' + esc(f.name || '') + '</span><small>' + esc(size(Number(f.size || 0))) + '</small></p>'
    var many = pv.files.length > 1
    var rb = function (a, ic, label, cls) { return '<button type="button" class="dv-pv-b' + (cls ? ' ' + cls : '') + '" data-pv="' + a + '" title="' + esc(label) + '" aria-label="' + esc(label) + '">' + sv(ic) + '</button>' }
    pvEl.innerHTML = '<div class="dv-pv-veil" data-pv="close"></div><div class="dv-pv-col">'
      + '<div class="dv-pv-stage k-' + k + '">' + stage
      + (many ? rb('prev', '<path d="m14.5 6-6 6 6 6"/>', '‹', 'dv-pv-nav l') + rb('next', '<path d="m9.5 6 6 6-6 6"/>', '›', 'dv-pv-nav r') + '<span class="dv-pv-count">' + (pv.i + 1) + ' / ' + pv.files.length + '</span>' : '') + '</div>'
      + '<div class="dv-pv-info" id="dv-pv-info"></div></div>'
    if (lmInline) { $('dv-pv-info').appendChild($('lm-card')); lmPaint() }
    if (k === 'audio' && f && f.view) {
      var a = $('get-aud'), host = $('dv-pv-aud')
      if (a && host) { if (!audHome) audHome = { p: a.parentNode, n: a.nextSibling }; host.appendChild(a); audLoad(f, true) }
    }
  }
  pvEl.addEventListener('click', async function (e) {
    var b = e.target.closest('[data-pv]'); if (!b) return
    var a = b.dataset.pv, m = pv.m, f = pv.files[pv.i]
    if (a === 'close') { pvClose(); return }
    if (a === 'prev' || a === 'next') { pv.i = (pv.i + (a === 'next' ? 1 : pv.files.length - 1)) % pv.files.length; pvPaint(); return }
    if (!m) return
    if (a === 'copy') { try { await copyNow(PAGE + m.token); b.classList.add('ok'); setTimeout(function () { b.classList.remove('ok') }, 1400) } catch (x) {} return }
    if (a === 'dl' && f) { var l = document.createElement('a'); l.href = dlUrl(f); l.download = f.name || ''; document.body.appendChild(l); l.click(); l.remove(); return }
    if (a === 'fav') { favToggle(m); return }
    var n = pv.n
    if (a === 'mail') { pvClose(); lmOpen(n); setTimeout(function () { var x = $('lm-mail-to'); if (x) { x.focus(); x.scrollIntoView({ block: 'center', behavior: 'smooth' }) } }, 60); return }
    if (a === 'move') { var r = b.getBoundingClientRect(); dvPop.at = { x: r.left, y: r.top - 8 }; moveMenu(b, n); return }
    if (a === 'more') { var r2 = b.getBoundingClientRect(); moreMenu({ dataset: { more: String(n) } }, { x: r2.left, y: r2.top - 8 }); return }
  })
  document.addEventListener('keydown', function (e) {
    if (pvEl.hidden) return
    if (e.key === 'Escape' && $('dv-pop').hidden) pvClose()
    if (pv.files.length > 1 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !/^(INPUT|TEXTAREA)$/.test((e.target || {}).tagName || '')) { pv.i = (pv.i + (e.key === 'ArrowRight' ? 1 : pv.files.length - 1)) % pv.files.length; pvPaint() }
  })
  // ---- Studio Delivery in MyDrive (Alex, 30 Nov: "a folder Studio Delivery with everything I have there, grouped as
  // it is there, only plainer"): the projects one is in, their folders and files (each file's newest version); a file
  // previews here and can be sent by link or email, downloaded, or opened in the Studio. Read straight from the
  // roarstudio_* tables (the Studio's own rules decide what one sees); addresses and links come from its function. ----
  var STU = 'https://roartransfer.com/studio/'
  var stu = { p: null, f: [], t: [], v: {}, at: 0, busy: false }
  var DV_STU = '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'
  function loadStudio(force) {
    if (!user || stu.busy || (!force && stu.p && Date.now() - stu.at < 60e3)) return
    stu.busy = true
    Promise.all([
      sb.from('roarstudio_projects').select('id, title, artist, cover, owner, updated_at').order('updated_at', { ascending: false }),
      sb.from('roarstudio_folders').select('id, project_id, parent_id, name, position').order('position'),
      sb.from('roarstudio_tracks').select('id, project_id, folder_id, title, position').order('position')
    ]).then(function (rs) {
      stu.p = rs[0].data || []; stu.f = rs[1].data || []; stu.t = rs[2].data || []
      var ids = stu.t.map(function (t) { return t.id })
      if (!ids.length) return { data: [] }
      return sb.from('roarstudio_versions').select('id, track_id, project_id, n, label, file_name, size, mime, created_at, thumb').in('track_id', ids.slice(0, 1000)).order('n', { ascending: false })
    }).then(function (r) {
      stu.v = {}
      ;((r && r.data) || []).forEach(function (v) { if (!stu.v[v.track_id]) stu.v[v.track_id] = v })
      stu.at = Date.now()
    }).catch(function () {}).then(function () { stu.busy = false; if (drive) paintMine() })
  }
  async function stuApi(action, body) {
    var hd = { apikey: KEY, 'Content-Type': 'application/json' }
    try { var s0 = (await sb.auth.getSession()).data.session; if (s0) hd.Authorization = 'Bearer ' + s0.access_token } catch (e) {}
    var r = await fetch(URL_ + '/functions/v1/roarstudio', { method: 'POST', headers: hd, body: JSON.stringify(Object.assign({ action: action }, body || {})) })
    var d = await r.json().catch(function () { return { error: 'Error ' + r.status } })
    if (d.error) throw new Error(d.error)
    return d
  }
  function stuKind(v) { return v ? kindOfName({ type: v.mime, name: v.file_name }) : 'other' }
  // Studio Delivery as the other places (Alex, 6 Dec): tiles or rows with the slider, the count at the foot, picking with
  // the box or Cmd / Shift, dragging into a folder of the same project, Move and Download for the picks (no Delete here:
  // these are deliveries the client sees; delete inside Studio, Alex, 6 Dec "2")
  // a folder among the files, the size of a photo's tile (16:9), its name under a soft shade, ⋯ and the star on it (Alex, 6 Dec)
  var DOTS3 = '<circle cx="12" cy="5.5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="18.5" r="1.3" fill="currentColor"/>'
  // the folder drawn in the accent of the moment (red, green… whatever is set), a sheet peeking out (Alex, 6 Dec)
  var FOLD_ART = '<svg class="dv-fart" viewBox="0 0 64 50" aria-hidden="true"><path class="fa-back" d="M4 9a5 5 0 0 1 5-5h13.6a5 5 0 0 1 3.7 1.6L30 10h25a5 5 0 0 1 5 5v28a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><rect class="fa-sheet" x="11" y="13" width="42" height="24" rx="3"/><path class="fa-front" d="M4 21a5 5 0 0 1 5-5h46a5 5 0 0 1 5 5v22a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path class="fa-shine" d="M9 19.5h46"/></svg>'
  function foldTile(attr, name, sub, acts) {
    return '<div class="dv-tile dv-tile2 dv-foldtile" ' + attr + ' role="button" tabindex="0" title="' + esc(name + (sub ? ' · ' + sub : '')) + '" aria-label="' + esc(name) + '">'
      + '<span class="dv-pic dv-fpic">' + FOLD_ART + '<span class="dv-stn"><b>' + esc(name) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' + (acts ? '<span class="dv-tacts">' + acts + '</span>' : '') + '</span></div>'
  }
  function tileBtn(cls, attr, ic, label, on) { return '<button type="button" class="' + cls + (on ? ' on' : '') + '" ' + attr + ' aria-label="' + esc(label) + '" title="' + esc(label) + '">' + sv(ic) + '</button>' }
  function stuTrack(tid) { return stu.t ? stu.t.filter(function (t) { return t.id === tid })[0] : null }
  function stuFolderTracks(fid) { var ids = [fid]; for (var i = 0; i < ids.length; i++) stu.f.forEach(function (f) { if (f.parent_id === ids[i]) ids.push(f.id) }); return stu.t.filter(function (t) { return ids.indexOf(t.folder_id) >= 0 }) }
  function paintStudio() {
    delete $('dv-finfo').dataset.sel
    var q = ($('dv-q').value || '').trim().toLowerCase()
    if (!stu.p) { H('dv-body').innerHTML = '<p class="dv-empty"><span class="wait"></span></p>'; $('dv-finfo').textContent = ''; return }
    var pr = dvs.sp ? stu.p.filter(function (x) { return x.id === dvs.sp })[0] : null
    if (dvs.sp && !pr) { dvs.sp = ''; dvs.sf = '' }
    var fsz = function (ts) { return ts.reduce(function (n, t) { var v = stu.v[t.id]; return n + Number(v && v.size || 0) }, 0) }
    var nF = function (n) { return n + (n === 1 ? ' folder' : ' folders') }, nT = function (n) { return n + (n === 1 ? ' file' : ' files') }
    var ftile = function (attr, name, n) { return '<div class="dv-ftile" ' + attr + ' role="button" tabindex="0">' + sv(DV_FOLD) + '<b>' + esc(name) + '</b><em>' + n + '</em></div>' }
    var frow = function (attr, name, n) { return '<div class="dv-tr dv-ftr" ' + attr + ' role="button" tabindex="0"><span class="c-name"><span class="dv-ic dv-fic">' + sv(DV_FOLD) + '</span><span class="dv-nm"><b>' + esc(name) + '</b><small class="keep">' + esc(dv('nFiles')(n)) + '</small></span></span><span class="c-d"></span><span class="c-d"></span></div>' }
    var folds, tracks, h = ''
    if (!pr) {
      folds = stu.p.filter(function (x) { return !q || [x.title, x.artist].some(function (s) { return (s || '').toLowerCase().indexOf(q) >= 0 }) })
        .map(function (x) { return { attr: 'data-sp="' + x.id + '"', name: x.title || 'Untitled', ts: stu.t.filter(function (t) { return t.project_id === x.id }) } })
      tracks = []
      $('dv-finfo').textContent = folds.length ? (folds.length + (folds.length === 1 ? ' project' : ' projects')) + ' · ' + nT(stu.t.length) + ' · ' + sz(fsz(stu.t)) : 'No projects'
    } else {
      var fid = dvs.sf || null
      folds = stu.f.filter(function (f) { return f.project_id === pr.id && (f.parent_id || null) === fid && (!q || f.name.toLowerCase().indexOf(q) >= 0) })
        .map(function (f) { return { attr: 'data-sf="' + f.id + '"', name: f.name, ts: stuFolderTracks(f.id) } })
      tracks = stu.t.filter(function (t) { return t.project_id === pr.id && (t.folder_id || null) === fid && (!q || (t.title || '').toLowerCase().indexOf(q) >= 0)  && (!dvs.type || stuKind(stu.v[t.id]) === dvs.type) })
      $('dv-finfo').textContent = folds.length || tracks.length ? [folds.length ? nF(folds.length) : '', tracks.length ? nT(tracks.length) + ' · ' + sz(fsz(tracks)) : ''].filter(Boolean).join(' · ') : 'No files'
    }
    if (!folds.length && !tracks.length) { H('dv-body').innerHTML = '<p class="dv-empty">' + sv(pr ? DV_FOLD : DV_STU) + '<span>' + esc(stu.p.length || pr ? dv('none') : dv('stuNone')) + '</span></p>'; return }
    var tname = function (t, v) { return t.title || (v && v.file_name) || 'Untitled' }
    var when = function (v) { return v ? dvShort(new Date(v.created_at).getTime()) : '' }
    if (dvs.view === 'list') {
      h = '<div class="dv-table dv-cols dv-stu-l" style="--dvcols:minmax(200px,1fr) 110px 120px">'
        + '<div class="dv-tr dv-thead"><span>' + esc(dv('name')) + '</span><span class="c-d">' + esc(dv('size')) + '</span><span class="c-d">' + esc(dv('sent')) + '</span></div>'
        + folds.map(function (f) { return frow(f.attr, f.name, f.ts.length) }).join('')
        + tracks.map(function (t) {
          var v = stu.v[t.id], k = stuKind(v)
          return '<div class="dv-tr dv-stu' + (v ? '' : ' off') + '" data-st="' + t.id + '"' + (v ? ' data-sv="' + v.id + '"' : '') + ' role="button" tabindex="0" draggable="true">'
            + '<span class="c-name"><span class="dv-ic" style="--kc:' + KC[k] + '">' + sv(DV_IC[k]) + (v && v.thumb ? '<img src="' + esc(v.thumb) + '" alt="" loading="lazy" data-gone>' : '') + '</span><span class="dv-nm"><b title="' + esc(tname(t, v)) + '">' + esc(tname(t, v)) + '</b><small>' + esc(v ? 'v' + v.n + (v.label ? ' · ' + v.label : '') : dv('noPv')) + '</small></span></span>'
            + '<span class="c-d">' + esc(v ? sz(v.size) : '') + '</span><span class="c-d">' + esc(when(v)) + '</span></div>'
        }).join('') + '</div>'
    } else {
      h = '<div class="dv-grid">' + folds.map(function (f) { return foldTile(f.attr, f.name, dv('nFiles')(f.ts.length), tileBtn('dv-more', 'data-stmore="' + f.attr.replace(/^data-|"/g, '').replace('=', ':') + '"', DOTS3, 'More')) }).join('')
        + (tracks.length ? tracks.map(function (t) {
          var v = stu.v[t.id], k = stuKind(v)
          var tip = tname(t, v) + (v ? ' · v' + v.n + ' · ' + sz(v.size) : '')
          return '<div class="dv-tile dv-tile2' + (v ? '' : ' off') + '" data-st="' + t.id + '"' + (v ? ' data-sv="' + v.id + '"' : '') + ' role="button" tabindex="0" title="' + esc(tip) + '" aria-label="' + esc(tname(t, v)) + '" draggable="true">'
            + '<span class="dv-pic" style="--kc:' + KC[k] + '">' + sv(DV_IC[k]) + (v && v.thumb ? '<img src="' + esc(v.thumb) + '" alt="" loading="lazy" data-gone>' : '') + '<span class="dv-stn">' + esc(tname(t, v)) + '</span></span></div>'
        }).join('') : '') + '</div>'
    }
    H('dv-body').innerHTML = h
  }
  function hideNum(v) { return 'v' + v.n + (v.label ? ' · ' + v.label : '') + ' · ' }
  function stuTitle() {
    var pr = dvs.sp && stu.p ? stu.p.filter(function (x) { return x.id === dvs.sp })[0] : null
    if (!pr) return dv('stu')
    var f = dvs.sf ? stu.f.filter(function (x) { return x.id === dvs.sf })[0] : null
    return f ? f.name : (pr.title || 'Untitled')
  }
  function stuUp() {
    if (dvs.sf) { var f = stu.f.filter(function (x) { return x.id === dvs.sf })[0]; dvs.sf = f && f.parent_id ? f.parent_id : '' }
    else dvs.sp = ''
    paintMine()
  }
  // a Studio file's preview: the same window, its own buttons
  async function stuPreview(vid) {
    var v = null; for (var k in stu.v) if (stu.v[k].id === vid) v = stu.v[k]
    if (!v) return
    var t = stu.t.filter(function (x) { return x.id === v.track_id })[0] || {}
    pv = { m: null, stu: v, files: [], i: 0, d: 'wait' }
    pvEl.hidden = false; document.documentElement.classList.add('dv-pv-on'); stuPaint(t)
    try {
      var d = await stuApi('url', { version: v.id })
      if (pv.stu !== v) return
      pv.d = null; pv.files = [{ name: v.file_name, size: v.size, type: v.mime, view: d.url }]
    } catch (e) { if (pv.stu === v) pv.d = { error: e.message } }
    stuPaint(t)
  }
  function stuPaint(t) {
    var v = pv.stu; if (!v) return
    try { audStop() } catch (e) {}
    var a0 = $('get-aud'); if (audHome && a0 && a0.parentNode !== audHome.p) audHome.p.insertBefore(a0, audHome.n)
    var f = pv.files[0], k = stuKind(v), stage = ''
    if (pv.d === 'wait') stage = '<span class="wait"></span>'
    else if (!f) stage = '<p class="dv-pv-none">' + sv(DV_IC.other) + '<span>' + esc(pv.d && pv.d.error || dv('noPv')) + '</span></p>'
    else if (k === 'image') stage = '<img src="' + esc(f.view) + '" alt="">'
    else if (k === 'video') stage = '<video src="' + esc(f.view) + '" controls playsinline autoplay preload="auto"></video>'
    else if (k === 'audio') stage = '<div class="dv-pv-aud" id="dv-pv-aud"></div>'
    else stage = '<p class="dv-pv-none">' + sv(DV_IC.other) + '<span>' + esc(v.file_name || '') + '</span><small>' + esc(size(Number(v.size || 0))) + '</small></p>'
    var rb = function (a, ic, label) { return '<button type="button" class="dv-pv-b" data-sa="' + a + '" title="' + esc(label) + '" aria-label="' + esc(label) + '">' + sv(ic) + '</button>' }
    pvEl.innerHTML = '<div class="dv-pv-veil" data-pv="close"></div><div class="dv-pv-card">'
      + '<div class="dv-pv-top"><span class="dv-pv-name"><b>' + esc(t.title || v.file_name) + '</b><small>' + esc('v' + v.n + ' · ' + sz(v.size) + ' · ' + dv('stu')) + '</small></span>'
      + '<button type="button" class="dv-pv-b" data-pv="close" aria-label="' + esc(dv('closeT')) + '">' + sv('<path d="M6 6l12 12M18 6 6 18"/>') + '</button></div>'
      + '<div class="dv-pv-stage k-' + k + '">' + stage + '</div>'
      + '<div class="dv-pv-acts">'
      + rb('link', '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', dv('copy'))
      + rb('mail', '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>', dv('mailT'))
      + rb('dl', '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>', dv('dlT'))
      + rb('open', '<path d="M14 4h6v6M20 4l-9 9M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>', dv('openStu'))
      + '</div></div>'
    if (k === 'audio' && f) {
      var a = $('get-aud'), host = $('dv-pv-aud')
      if (a && host) { if (!audHome) audHome = { p: a.parentNode, n: a.nextSibling }; host.appendChild(a); audLoad(f, true) }
    }
  }
  // a share link of this file in the Studio (listen, comment, download), made once a visit and kept
  var stuLinks = {}
  async function stuLink(v) {
    if (stuLinks[v.track_id]) return stuLinks[v.track_id]
    var d = await stuApi('share-create', { project: v.project_id, kind: 'review', track: v.track_id, comment: true, download: true })
    return (stuLinks[v.track_id] = STU + '?s=' + d.token)
  }
  pvEl.addEventListener('click', async function (e) {
    var b = e.target.closest('[data-sa]'); if (!b || !pv.stu) return
    var v = pv.stu, a = b.dataset.sa
    try {
      if (a === 'open') { window.open(STU + '#t/' + v.track_id, '_blank', 'noopener'); return }
      if (a === 'dl') { var d = await stuApi('url', { version: v.id, download: true }); var l = document.createElement('a'); l.href = d.url; l.download = v.file_name || ''; document.body.appendChild(l); l.click(); l.remove(); return }
      var u = await stuLink(v)
      if (a === 'link') { await copyNow(u); b.classList.add('ok'); setTimeout(function () { b.classList.remove('ok') }, 1400) }
      if (a === 'mail') { var t = stu.t.filter(function (x) { return x.id === v.track_id })[0] || {}; location.href = 'mailto:?subject=' + encodeURIComponent(t.title || v.file_name || '') + '&body=' + encodeURIComponent(u) }
    } catch (x) { window.alert(x.message) }
  })
  // ---- Upload: the files go up as they are, each its own link, 30 days (or what is left of their month), no window; a small box at the foot shows it ----
  var dvUp = null
  var upBox = document.createElement('div'); upBox.className = 'dv-upbox'; upBox.hidden = true
  document.body.appendChild(upBox)
  function upPaint() {
    if (!dvUp) { upBox.hidden = true; return }
    var u = dvUp, p = u.total ? Math.min(1, u.done / u.total) : 0, line = u.name + ' · ' + Math.round(p * 100) + '%' + (u.left ? ' · ' + u.left : '')
    upBox.hidden = false
    // only the words and the bar change while a file goes up, so a press on Stop is never lost
    if (!u.end && upPaint.at === u && upPaint.i === u.i && upBox.querySelector('.dv-bar i')) { upBox.querySelector('small').textContent = line; upBox.querySelector('.dv-bar i').style.width = Math.round(p * 100) + '%'; return }
    upPaint.at = u; upPaint.i = u.end ? -1 : u.i
    upBox.innerHTML = '<div class="dv-up-h"><b>' + esc(u.end ? (u.ok ? dv('upped')(u.ok) : dv('upNone')) : dv('upping')(Math.min(u.i + 1, u.n), u.n)) + '</b>'
      + (u.end ? '<button type="button" class="dv-up-x" data-upx aria-label="Close">' + sv('<path d="M6 6l12 12M18 6 6 18"/>') + '</button>' : '<button type="button" class="pill sm" data-upstop>' + esc(dv('upStop')) + '</button>') + '</div>'
      + (u.end ? (u.err ? '<small class="dv-up-err">' + esc(u.err) + '</small>' : '') : '<small>' + esc(line) + '</small><i class="dv-bar"><i style="width:' + Math.round(p * 100) + '%"></i></i>')
  }
  upBox.addEventListener('click', function (e) {
    if (e.target.closest('[data-upx]')) { dvUp = null; upPaint(); return }
    if (e.target.closest('[data-upstop]')) { stopped = true; xhrs.slice().forEach(function (x) { x.abort() }) }
  })
  async function dvUpload(list) {
    var fs = [].slice.call(list || []).filter(function (f) { return f && f.size > 0 })
    if (!fs.length) return
    if (busy) { window.alert(dv('busyUp')); return }
    var folder = dvs.nav.indexOf('f:') === 0 ? dvs.nav.slice(2) : null
    var keepFiles = files, keepDays = DAYS, keepMode = mode
    files = fs; DAYS = isProNow() ? Math.min(30, spaceNow().most) : 7; mode = 'link'
    var all = total(), tooMuch = all > lim(); files = keepFiles // Send's own list is only borrowed for the sum
    if (tooMuch) { var msg = w('over')(limG()); DAYS = keepDays; mode = keepMode; window.alert(msg); return }
    busy = true; stopped = false
    dvUp = { n: fs.length, i: 0, ok: 0, done: 0, total: all, name: fs[0].name, end: false, err: '' }
    upPaint()
    var before = 0
    for (var i = 0; i < fs.length; i++) {
      if (stopped) break
      var f = fs[i]; dvUp.i = i; dvUp.name = f.name; upPaint()
      try {
        var coverP1 = makeCover([f])
        var m = await upOne(f, before)
        var cover = await Promise.race([coverP1, wait(8000).then(function () { return '' })])
        try { await bridge({ action: 'bundle', tokens: [m.token], title: '', message: '', recipients: [], password: '', notify: mails.downloads, payLock: false, cover: cover || undefined }) } catch (x) {}
        if (folder) { var r = await sb.from('roar_transfer_folder_items').upsert({ owner: user.id, token: m.token, folder: folder }); if (!r.error) dvF.of[m.token] = folder }
        dvUp.ok++
      } catch (e) {
        if (stopped || e.message === 'cancelled') break
        dvUp.err = f.name + ': ' + (e.message === 'offline' ? w('offline') : e.message)
      }
      before += f.size; dvUp.done = before; upPaint()
    }
    busy = false; DAYS = keepDays; mode = keepMode
    if (stopped && !dvUp.err) dvUp.err = w('stopped')
    dvUp.end = true; upPaint()
    var me = dvUp; setTimeout(function () { if (dvUp === me && !me.err) { dvUp = null; upPaint() } }, 5000)
    loadMine()
  }
  // ---- My transfers ----
  // Emails from RoarTransfer (Alex, 3 Nov): "downloaded" and "someone sent you files" can be turned off, both on until
  // then (roar_transfer_mail_prefs, supabase/transfer-mail-prefs.sql in roarme; the Edge Functions skip who turned one off)
  var mails = { downloads: true, received: true }
  function loadMails() {
    if (!user) return
    sb.from('roar_transfer_mail_prefs').select('downloads, received').maybeSingle().then(function (r) {
      if (r.error) return
      mails = r.data || { downloads: true, received: true }
      $('em-dl').checked = mails.downloads; $('em-got').checked = mails.received
      $('op-notify').checked = mails.downloads // a new transfer's own box follows it
      $('mine-mails').hidden = false
    })
  }
  function setMail(k, v) {
    if (!user) return
    var row = { user_id: user.id, downloads: mails.downloads, received: mails.received }
    row[k] = v
    sb.from('roar_transfer_mail_prefs').upsert(row).then(function (r) {
      if (r.error) { $(k === 'downloads' ? 'em-dl' : 'em-got').checked = !v; return }
      mails = { downloads: row.downloads, received: row.received }
      if (k === 'downloads') $('op-notify').checked = v
    })
  }
  $('em-dl').addEventListener('change', function () { setMail('downloads', this.checked) })
  $('em-got').addEventListener('change', function () { setMail('received', this.checked) })
  var mineSeq = 0
  function loadMine() {
    var seq = ++mineSeq // only the newest answer is drawn
    loadMails(); loadFolders(); loadSpace()
    Promise.all([sb.rpc('roar_my_transfers'), sb.rpc('roar_my_bundles'), sb.rpc('roar_transfer_inbox_files'), sb.rpc('roar_transfer_binned')]).then(function (rs) {
      if (seq !== mineSeq) return
      var r = rs[0]
      if (r.error) { $('mine-err').textContent = r.error.message; $('mine-err').hidden = false; return }
      // what people sent to my page (Alex, 6 Dec): my own files in MyDrive, each drop a folder in Received named by who sent it
      var gotRows = (rs[2] && !rs[2].error ? rs[2].data || [] : []).map(function (f) {
        return { got: true, drop: f.drop_id, from: f.sender_name || f.sender_email || 'Someone', fromEmail: f.sender_email || '', path: f.path, token: f.token, name: f.name, size: f.size, type: f.type,
          created_at: f.received_at, expires: f.expires_at, source: 'link', downloads: f.downloads, opens: 0, stopped: false, deleted: false }
      })
      // the Bin (Alex, 6 Dec): what was deleted in the last 30 days, kept until the Bin is emptied; a file sent to my page
      // comes back into the Bin with who sent it
      var binR = rs[3] && !rs[3].error ? rs[3].data || [] : []
      binSet = {}; binR.forEach(function (x) { binSet[x.path] = x.binned_at })
      binR.forEach(function (f) { if (f.drop_id) gotRows.push({ got: true, drop: f.drop_id, from: f.sender_name || f.sender_email || 'Someone', fromEmail: f.sender_email || '', path: f.path, token: f.token, name: f.name, size: f.size, type: f.type,
        created_at: f.received_at || f.binned_at, expires: f.binned_at, source: 'link', downloads: 0, opens: 0, stopped: true, deleted: false }) })
      var kOf = function (m) { return [m.token, m.path, m.created_at].join('|') }, was = (mine || []).map(kOf), lmK = lmM() ? kOf(lmM()) : '', pvK = pv.m ? kOf(pv.m) : ''
      $('mine-err').hidden = true; mine = byUpload(r.data || [], rs[1].error ? [] : rs[1].data || []).concat(gotRows)
      mine.forEach(function (m) { m.binned = isBinned(m) })
      // a window or a menu that is open keeps to its own file when the list has changed (28 Dec 2026)
      if (lmK) lmN = mine.map(kOf).indexOf(lmK)
      if (pvK) { pv.n = mine.map(kOf).indexOf(pvK); if (pv.n >= 0) pv.m = mine[pv.n] }
      if (was.join() !== mine.map(kOf).join() && !$('dv-pop').hidden) dvPopClose()
      paintMine(); if (lmK) lmPaint()
    })
    loadPro()
  }
  // one row an upload (Alex, 15 Nov: "I sent 10 files: show me one link for the 10, not one by one"): the files of an
  // upload of many (roar_my_bundles) become one row whose link is the upload's own; one file stays one row
  function byUpload(rows, bundles) {
    var of = {}, made = {}, out = [], to = {}
    // who each file went to by email: every upload or resend that holds it (Alex, 15 Nov: "show me which email it went to")
    bundles.forEach(function (b) { (b.tokens || []).forEach(function (t) { (b.recipients || []).forEach(function (e) { (to[t] = to[t] || {})[e] = 1 }) }) })
    bundles.forEach(function (b) { if ((b.tokens || []).length > 1) (b.tokens || []).forEach(function (t) { of[t] = b }) })
    // the upload a file came in, for its picture (og/<upload>.jpg, made when it was sent)
    var up = {}; bundles.forEach(function (b) { (b.tokens || []).forEach(function (t) { if (!up[t]) up[t] = b.token }) })
    rows.forEach(function (m) { if (m.token && up[m.token]) m.cover = up[m.token] })
    var one = {}; bundles.forEach(function (b) { if ((b.tokens || []).length === 1 && b.title) one[b.tokens[0]] = b.title })
    rows.forEach(function (m) { if (m.token && one[m.token]) { m.fileName = m.name; m.name = one[m.token] } })
    rows.forEach(function (m) {
      var b = m.token && of[m.token]
      if (m.token && to[m.token]) m.sentTo = Object.keys(to[m.token])
      if (!b) { out.push(m); return }
      var g = made[b.token]
      if (!g) {
        g = made[b.token] = { bundle: b.token, token: b.token, cover: b.token, files: [], title: b.title || '', type: 'bundle', source: 'link', path: 'bundle:' + b.token,
          created_at: b.created_at || m.created_at, expires: m.expires, size: 0, downloads: 0, opens: 0, stopped: true, deleted: true, sentTo: [] }
        out.push(g)
      }
      g.files.push(m)
      ;(m.sentTo || []).forEach(function (e) { if (g.sentTo.indexOf(e) < 0) g.sentTo.push(e) })
      g.size += Number(m.size || 0)
      g.downloads = Math.max(g.downloads, Number(m.downloads || 0))
      g.opens = Math.max(g.opens, Number(m.opens || 0))
      if (new Date(m.expires) > new Date(g.expires)) g.expires = m.expires
      g.stopped = g.stopped && !!m.stopped; g.deleted = g.deleted && !!m.deleted
    })
    out.forEach(function (g) {
      if (!g.files) return
      var n = g.files.length
      g.name = g.title || (n === 1 ? g.files[0].name : (lang === 'el' ? n + ' αρχεία' : n + ' files') + ' · ' + g.files[0].name + (n > 1 ? (lang === 'el' ? ' κ.ά.' : ' and more') : ''))
      if (n === 1) { var f = g.files[0]; g.type = f.type }
    })
    return out
  }
  // the file token roartransfer-pro knows a row by (an upload's first file)
  function proTok(m) { return m && m.files ? m.files[0].token : m && m.token }
  function paintMine() {
    $('mine-q').placeholder = w('find')
    if (!mine) { $('mine-facts').textContent = '\u00a0'; H('mine-list').innerHTML = loading; return }   // the totals' line keeps its place while the list comes, so nothing drops when it fills (Alex, 2 Dec)
    // the totals in one quiet line (Alex, 10 Nov: "too many lines"; four big tiles until then)
    var own = mine.filter(function (m) { return !m.got }), act = own.filter(live)
    $('mine-facts').textContent = own.length ? [w('nTransfers')(own.length), sz(sum(own, 'size')), fmtN(act.length) + ' ' + w('tActive'), w('dls')(sum(own, 'downloads'))].join(' · ') : ''
    var shown = filt(mine.filter(function (m) { return !m.stopped && !m.got }), mineF, $('mine-q').value)
    if (paintDrive(shown)) return
    H('mine-list').innerHTML = shown.length ? shown.map(function (m) { return row(m, mine.indexOf(m), false) }).join('') : note(mine.length ? w('noneFound') : w('noneYet'))
    paintPick(shown)
  }
  // ---- Select (Alex, 2 Nov: "select, to delete many links at once") ----
  var picks = null
  function pickable(shown) { return (shown || []).filter(function (m) { return live(m) && m.source === 'link' }).map(function (m) { return mine.indexOf(m) }) }
  function paintPick(shown) {
    $('mine-sel').querySelector('span').textContent = w('sel')
    $('mine-sel').hidden = !!picks || !pickable(shown).length
    $('mine-selbar').hidden = !picks
    if (!picks) return
    var n = Object.keys(picks).length, all = pickable(shown)
    $('mine-seln').textContent = w('selN')(n)
    $('mine-selall').textContent = n && n === all.length ? w('selNone') : w('selAll')
    $('mine-selx').textContent = w('selX')
    $('mine-seldel').querySelector('span').textContent = w('selDel') + (n ? ' (' + n + ')' : '')
    $('mine-seldel').disabled = !n
  }
  function shownMine() { return filt(mine.filter(function (m) { return !m.stopped }), mineF, $('mine-q').value) }
  $('mine-sel').addEventListener('click', function () { picks = {}; paintMine() })
  $('mine-selx').addEventListener('click', function () { picks = null; paintMine() })
  $('mine-selall').addEventListener('click', function () {
    var all = pickable(shownMine())
    if (Object.keys(picks).length === all.length) picks = {}; else { picks = {}; all.forEach(function (i) { picks[i] = 1 }) }
    paintMine()
  })
  $('mine-list').addEventListener('click', function (e) {
    if (!picks) return
    var li = e.target.closest('[data-pick]'); if (!li) return
    e.stopImmediatePropagation()
    var i = +li.dataset.pick
    if (picks[i]) delete picks[i]; else picks[i] = 1
    li.classList.toggle('picked', !!picks[i]); paintPick(shownMine())
  }, true)
  $('mine-seldel').addEventListener('click', async function () {
    var list = Object.keys(picks || {}).map(function (i) { return mine[+i] }).filter(Boolean)
    if (!list.length || !await rtAsk(delAsk(list))) return
    var b = $('mine-seldel'), bad = []
    b.disabled = true; $('mine-selx').disabled = true; $('mine-selall').disabled = true
    for (var k = 0; k < list.length; k++) {
      b.querySelector('span').textContent = w('selDel') + ' ' + (k + 1) + '/' + list.length
      try { await stopOne(list[k]) } catch (x) { bad.push(list[k].name + ': ' + x.message) }
    }
    $('mine-selx').disabled = false; $('mine-selall').disabled = false
    picks = null
    if (bad.length) window.alert(bad.join('\n'))
    loadMine()
  })
  segs('mine-seg', function (f) { mineF = f; paintMine() })
  $('mine-q').addEventListener('input', paintMine)
  rowActs('mine-list', function () { return mine }, loadMine)

  // ---- Admin ----
  var KC = { video: '#ff5a4e', image: '#ffb35c', audio: '#7cc4ff', other: '#a0a7b3' }
  function admErr(m) { $('adm-err').textContent = m; $('adm-err').hidden = false }
  function loadAdmin() {
    if (!isAdmin) return
    $('adm-err').hidden = true
    sb.rpc('roar_admin_transfer_stats', { days: Number(adm.days || 0) }).then(function (r) { if (r.error) admErr(r.error.message); else { adm.stats = r.data; paintStats() } })
    // what sits on RoarMe's own storage and not on R2 (its Admin showed it until 27 Dec): only the version with no days counts it
    sb.rpc('roar_admin_transfer_stats').then(function (r) { if (!r.error) { adm.roar = r.data; paintStore() } })
    adm.usage = null; paintStore()
    bridge({ action: 'usage' }).then(function (d) { adm.usage = d; paintStore(); paintStats() }).catch(function (e) { adm.usage = { error: e.message }; paintStore() })
    sb.rpc('roar_admin_transfer_accounts').then(function (r) { if (r.error) admErr(r.error.message); else { adm.acc = r.data || []; paintAcc() } })
    loadAdmPro(); paintAdmBg()
    loadAdmList(false)
  }
  function loadAdmList(next) {
    if (adm.busy) return
    adm.busy = true; $('adm-more').disabled = true
    var before = next && adm.list && adm.list.length ? adm.list[adm.list.length - 1].created_at : null
    sb.rpc('roar_admin_transfers', { before: before, lim: ADM_PAGE, who: adm.who ? adm.who.id : null }).then(function (r) {
      adm.busy = false; $('adm-more').disabled = false
      if (r.error) { admErr(r.error.message); return }
      var d = r.data || []
      adm.list = next ? adm.list.concat(d) : d; adm.more = d.length === ADM_PAGE; paintAdmList()
    })
  }
  function paintStats() {
    var s = adm.stats
    if (!s) { $('adm-facts').innerHTML = ''; $('adm-chart').innerHTML = ''; $('adm-kinds').innerHTML = ''; $('adm-top').innerHTML = loading; return }
    $('adm-facts').innerHTML = tile('i-up', fmtN(s.transfers), w('tTransfers') + ' · ' + w('chatLink')(fmtN(s.from_chat), fmtN(s.from_link)))
      + tile('i-file', sz(s.bytes), w('tSent')) + tile('i-user', fmtN(s.senders), w('tSenders'))
      + tile('i-down', fmtN(s.downloads), w('tDownloads') + ' · ' + w('opensN')(Number(s.opens)))
      + tile('i-timer', fmtN(s.active), w('tActive') + ' · ' + sz(s.active_bytes)) + tile('i-box', adm.usage && !adm.usage.error ? sz(adm.usage.bytes) : '…', w('tStored')(adm.usage && !adm.usage.error ? Number(adm.usage.files) : 0))
      + tile('i-cal', fmtN(s.week), w('tWeek') + ' · ' + sz(s.week_bytes)) + tile('i-file', sz(s.biggest), w('tBiggest'))
    var days = s.days || [], max = Math.max.apply(null, days.map(function (d) { return Number(d.bytes) }).concat([1]))
    $('adm-chart').innerHTML = '<div class="cols" style="grid-template-columns:repeat(' + Math.max(1, days.length) + ',minmax(0,1fr))">' + days.map(function (d) {
      var b = Number(d.bytes)
      return '<i' + (b ? '' : ' class="z"') + ' style="height:' + (b ? Math.max(4, b / max * 100) : 2) + '%" title="' + esc(dayD(d.day) + ': ' + w('nTransfers')(Number(d.n)) + ' · ' + sz(b)) + '"></i>'
    }).join('') + '</div>' + (days.length ? '<div class="ax"><span>' + dayD(days[0].day) + '</span><span>' + dayD(days[days.length - 1].day) + '</span></div>' : '')
    var kinds = (s.kinds || []).slice().sort(function (a, b) { return b.bytes - a.bytes }), kb = sum(kinds, 'bytes')
    $('adm-kinds').innerHTML = kinds.length
      ? '<div class="bar">' + kinds.map(function (k) { return '<i style="width:' + (kb ? k.bytes / kb * 100 : 100 / kinds.length) + '%;background:' + KC[k.kind] + '"></i>' }).join('') + '</div>'
        + '<div class="lg">' + kinds.map(function (k) { return '<span style="--c:' + KC[k.kind] + '">' + w('k_' + k.kind) + ' <b>' + fmtN(k.n) + '</b> · ' + sz(k.bytes) + '</span>' }).join('') + '</div>'
      : '<p class="empty">' + w('noneAll') + '</p>'
    var top = s.top || []
    $('adm-top').innerHTML = top.length ? top.map(function (u, n) {
      return '<li data-who="' + n + '"><span class="rank">' + (n + 1) + '</span>' + av(u) + '<span class="ft"><b>' + esc(nameOf(u)) + '</b><small>' + esc(u.email || '') + '</small>'
        + '<span class="chips"><i class="dl">' + sz(u.bytes) + '</i><i>' + w('nTransfers')(Number(u.n)) + '</i><i>' + w('dls')(Number(u.downloads)) + '</i>' + (u.last ? '<i>' + w('lastSent') + ' ' + dayT(u.last) + '</i>' : '') + '</span></span></li>'
    }).join('') : note(w('noneAll'))
  }
  function paintStore() {
    var u = adm.usage, el = $('adm-store')
    if (!u) { el.innerHTML = loading; return }
    var rm = adm.roar && adm.roar.stored != null ? '<i>' + w('stRoar') + ' ' + sz(adm.roar.stored_bytes) + ' · ' + w('stFiles')(Number(adm.roar.stored)) + '</i>' : ''
    if (u.error) { el.innerHTML = note(esc(u.error)) + (rm ? '<div class="chips">' + rm + '</div>' : ''); return }
    var inc = 1e10, used = Number(u.bytes), pct = Math.min(100, used / inc * 100), over = used > inc
    var GBd = function (n) { return (n / 1e9).toFixed(2) + ' GB' }
    var cost = over ? (Math.ceil((used - inc) / 1e9 * 100) / 100 * 0.015).toFixed(2) : '0.00'
    el.innerHTML = '<div class="meter' + (over ? ' over' : pct > 80 ? ' warn' : '') + '"><span class="bar"><i style="width:' + pct.toFixed(1) + '%"></i></span>'
      + '<small><b>' + GBd(used) + '</b> ' + w('stOf') + ' · ' + (over ? w('stOver')(GBd(used - inc)) : w('stLeft')(GBd(inc - used))) + ' · ' + w('stFiles')(Number(u.files)) + '</small></div>'
      + '<div class="chips"><i>' + w('stAcc') + ' ' + sz(u.free) + '</i><i>FastTransfer ' + sz(u.guest) + '</i><i>Pro ' + sz(u.pro) + '</i>' + (Number(u.other) ? '<i>' + w('stOther') + ' ' + sz(u.other) + '</i>' : '') + rm + (Number(u.open) ? '<i class="bad">' + w('stOpen')(Number(u.open)) + '</i>' : '') + '</div>'
      + '<p class="hint">' + w('stHint')(cost) + '</p>'
  }
  function paintAcc() {
    var a = adm.acc
    if (!a) { $('adm-acc').innerHTML = loading; $('adm-acc-n').textContent = ''; $('adm-acc-sum').textContent = ''; return }
    var week = Date.now() - 7 * 864e5
    $('adm-acc-n').textContent = fmtN(a.length); $('tc-acc').textContent = fmtN(a.length)
    $('adm-acc-sum').textContent = w('accSum')(a.filter(function (u) { return new Date(u.created_at).getTime() > week }).length, a.filter(function (u) { return Number(u.n) > 0 }).length, a.filter(function (u) { return !u.confirmed }).length)
    $('adm-acc').innerHTML = a.length ? a.map(function (u, n) {
      var isPro = proIds()[u.id]
      // tidier than a row of chips (Alex, 2 Nov): the name with its tags, the numbers bold in one line, the dates quiet below
      var num = function (t) { var i = t.indexOf(' '); return '<span><b>' + esc(t.slice(0, i)) + '</b> ' + esc(t.slice(i + 1)) + '</span>' }
      var nums = [num(w('nTransfers')(Number(u.n)))].concat(Number(u.n) ? [num(sz(u.bytes)), num(w('dls')(Number(u.downloads)))] : [])
      var dates = [w('joined') + ' ' + dayT(u.created_at)].concat(Number(u.n) ? [w('lastSent') + ' ' + dayT(u.last)] : [], u.last_sign_in_at ? [w('lastIn') + ' ' + dayT(u.last_sign_in_at)] : [])
      return '<li data-acc="' + n + '">' + av(u) + '<span class="ft"><b class="acc-n">' + esc(nameOf(u)) + (isPro ? ' <i class="tag pro">PRO</i>' : '') + (u.confirmed ? '' : ' <i class="tag bad">' + w('unconfC') + '</i>') + '</b><small>' + esc(u.email || '') + '</small>'
        + '<span class="acc-nums">' + nums.join('') + '</span><span class="acc-dates">' + esc(dates.join(' · ')) + '</span></span>'
        + (isPro || !admPro.list ? '' : '<span class="acc-pro"><button type="button" class="pill sm" data-trial="' + esc(u.id) + '"><span>' + pw('trial') + '</span></button><button type="button" class="pill sm" data-mkpro="' + esc(u.id) + '"><span>' + pw('make') + '</span></button></span>') + '</li>'
    }).join('') : note(w('noAcc'))
  }
  // a tap on an account shows only its transfers below
  $('adm-acc').addEventListener('click', function (e) {
    // Pro Trial (Alex, 2 Nov): an account row gives Pro for three months at one press
    var mk = e.target.closest('[data-trial]')
    if (mk) { grantPro({ id: mk.dataset.trial }, mk, 3); return }
    var mp = e.target.closest('[data-mkpro]')
    if (mp) { grantPro({ id: mp.dataset.mkpro }, mp); return }
    var li = e.target.closest('[data-acc]'); if (!li || !adm.acc) return
    adm.who = adm.acc[+li.dataset.acc]; adm.list = null; paintAdmList(); loadAdmList(false)
    // to the Transfers tab, showing only theirs
    var tb = $('adm-tab').querySelector('[data-f="all"]'); if (tb) tb.click()
  })
  function paintAdmList() {
    $('adm-q').placeholder = w('findAdm')
    $('adm-who').hidden = !adm.who
    if (adm.who) $('adm-who').querySelector('span').textContent = w('only') + ' ' + nameOf(adm.who)
    $('adm-who-x').setAttribute('aria-label', w('everyone'))
    if (!adm.list) { $('adm-list').innerHTML = loading; $('adm-more').hidden = true; return }
    var shown = filt(adm.list, adm.f, $('adm-q').value)
    $('adm-list').innerHTML = shown.length ? shown.map(function (m) { return row(m, adm.list.indexOf(m), true) }).join('') : note(adm.list.length ? w('noneFound') : w('noneAll'))
    $('adm-more').hidden = !adm.more
  }
  // a tap on someone in "Who sends the most" shows only their transfers; the x shows everyone's again
  $('adm-top').addEventListener('click', function (e) {
    var li = e.target.closest('[data-who]'); if (!li || !adm.stats) return
    adm.who = adm.stats.top[+li.dataset.who]; adm.list = null; paintAdmList(); loadAdmList(false)
    // to the Transfers tab, showing only theirs
    var tb = $('adm-tab').querySelector('[data-f="all"]'); if (tb) tb.click()
  })
  $('adm-who-x').addEventListener('click', function () { adm.who = null; adm.list = null; paintAdmList(); loadAdmList(false) })
  segs('adm-seg', function (f) { adm.f = f; paintAdmList() })
  $('adm-q').addEventListener('input', paintAdmList)
  $('adm-more').addEventListener('click', function () { loadAdmList(true) })
  rowActs('adm-list', function () { return adm.list }, loadAdmin)


  // My transfers in two for a Pro (Alex, 26 Oct; the Pro tab moved to Settings on 10 Nov): Sent, Received
  var MINE = { sent: 'mpane-sent', got: 'mpane-got' }, mineT = { tab: 'sent' }
  panes('mine-tab', MINE, mineT, function () {})

  // ---- a Pro's own link: details (Alex, 25 Oct: change expiry or password after sending; who opened, when, from where) ----
  var det = { token: '', data: null, busy: false, msg: '' }
  var country = function (c) { try { return c ? new Intl.DisplayNames([lang], { type: 'region' }).of(c) : '' } catch (e) { return c || '' } }
  // a link's password travels in a header, which takes only Latin letters: a Greek one could never open its link (28 Dec 2026)
  function pwPlain(p) { return /^[\x20-\x7e]*$/.test(p) }
  function saveDet(pwOff) {
    if (!det.data || det.busy) return
    var body = { action: 'edit', token: det.token }
    var p = $('det-pw') && $('det-pw').value
    if (det.pick) body.until = new Date(det.pick).toISOString()
    if (!pwOff && p && !pwPlain(p)) { window.alert(pw('pwLat')); return }
    if (pwOff) body.password = ''; else if (p) body.password = p
    if (!body.until && body.password == null) return
    det.busy = true; paintMine(); lmPaint()
    proCall(body).then(function (r) {
      det.busy = false; det.msg = pw('bSaved')
      if (r.until) det.data.expires = r.until
      det.pick = 0
      if (r.locked != null) det.data.locked = r.locked
      loadMine()
    }).catch(function (e) { det.busy = false; paintMine(); lmPaint(); window.alert(e.message) })
  }

  // Locked until paid (Alex, 10 Nov 2026): roartransfer-pro 'edit' sets it on the upload's link and every file of it
  function savePay(on) {
    if (!det.data || det.busy) return
    det.busy = true; det.msg = ''; paintMine(); lmPaint()
    proCall({ action: 'edit', token: det.token, payLock: on }).then(function (r) {
      det.busy = false; det.msg = pw('bSaved')
      if (r.payLock != null) det.data.payLock = r.payLock
      paintMine(); lmPaint()
    }).catch(function (e) { det.busy = false; paintMine(); lmPaint(); window.alert(e.message) })
  }

  // ---- the link's window (Alex, 10 Nov): what it is, Copy / Open, its details for a Pro, Delete apart in red ----
  var lmN = -1, lmInline = false
  function lmM() { return mine && lmN >= 0 ? mine[lmN] : null }
  // the preview's round buttons that the frame has no word button for (download, favourite, folder, more)
  function pvTools(bare, del) {
    var m = pv.m, f = pv.files[pv.i]; if (!m) return ''
    var rb = function (a, ic, label, cls) { return '<button type="button" class="dv-pv-b' + (cls ? ' ' + cls : '') + '" data-pv="' + a + '" title="' + esc(label) + '" aria-label="' + esc(label) + '">' + sv(ic) + '</button>' }
    return (bare ? '' : '<div class="dv-pv-acts lm-tools">')
      + (f && f.url ? rb('dl', '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>', dv('dlT')) : '')
      + rb('fav', '<path d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z"/>', isFav(m) ? dv('unfav') : dv('fav'), isFav(m) ? 'on' : '')
      + rb('move', DV_FOLD, dv('move'))
      + rb('more', '<circle cx="5.5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor"/>', dv('det'))
      + (del ? '<button type="button" class="dv-pv-b lm-trash" data-lmdel title="' + esc(w('stop')) + '" aria-label="' + esc(w('stop')) + '"><svg><use href="#i-trash"/></svg></button>' : '')
      + (bare ? '' : '</div>')
  }
  function lmOpen(n, inline) {
    lmN = n; var m = lmM(); if (!m) return
    lmInline = !!inline
    det = { token: '', data: null, busy: false, msg: '' }
    if (isProNow() && m.token && m.source === 'link') {
      det.token = proTok(m)
      proCall({ action: 'link', token: proTok(m) }).then(function (d) { if (det.token === proTok(m)) { det.data = d; lmPaint() } }).catch(function (e) { det.token = ''; lmPaint(); window.alert(e.message) })
    }
    if (lmInline) { document.documentElement.classList.add('lm-in'); var slot = $('dv-pv-info'); if (slot) slot.appendChild($('lm-card')); lmPaint(); return }
    $('lm').hidden = false; document.documentElement.classList.add('lm-on'); lmPaint()
  }
  async function lmMail() {
    var m = lmM(); if (!m) return
    var to = ($('lm-mail-to').value || '').split(/[\s,;]+/).filter(function (x) { return /@/.test(x) })
    if (!to.length) { lmMailMsg = { t: w('noTo'), bad: true }; lmPaint(); return }
    var tokens = m.files ? m.files.map(function (f) { return f.token }) : [m.token]
    var b = document.querySelector('[data-lmmail]'); if (b) b.disabled = true
    try {
      var r = await bridge({ action: 'bundle', tokens: tokens, title: m.title || '', message: '', recipients: to, notify: true })
      lmMailMsg = r.mailed ? { t: w('mailed')(r.mailed) } : { t: (r.mailErrors || []).join(', ') || 'Error', bad: true }
      if (r.mailErrors && r.mailErrors.length && r.mailed) lmMailMsg.t += ' ' + r.mailErrors.join(', ')
      if (r.mailed) loadMine()
    } catch (x) { lmMailMsg = { t: x.message, bad: true } }
    lmPaint()
  }
  function lmClose() { var c = $('lm-card'); if (c.parentNode !== $('lm')) $('lm').appendChild(c); lmInline = false; document.documentElement.classList.remove('lm-in'); lmAct = false; lmTab = ''; lmMailMsg = null; lmN = -1; det = { token: '', data: null, busy: false, msg: '' }; $('lm').hidden = true; document.documentElement.classList.remove('lm-on') }
  // an address half typed stays when the window is drawn again
  function lmPaint() {
    var x = $('lm-mail-to'), m = lmM(), k = m && m.token, v = x && lmPaint.k === k && !(lmMailMsg && !lmMailMsg.bad) ? x.value : '', foc = x && document.activeElement === x
    lmDraw(); lmPaint.k = k
    var y = $('lm-mail-to'); if (y && v) { y.value = v; if (foc) y.focus() }
  }
  function lmDraw() {
    var m = lmM(); if (!m) { if (!$('lm').hidden || lmInline) lmClose(); return }
    var on = live(m), left = new Date(m.expires).getTime() - Date.now()
    var st = m.deleted ? w('deleted') : m.stopped ? w('stoppedT') : on ? w('active') + ' · ' + leftText(left) : w('expired')
    var facts = [sz(m.size), when(m.created_at), where(m)].map(esc).join(' · ')
    var counts = w('dls')(Number(m.downloads || 0)) + (Number(m.opens) ? ' · ' + w('opensN')(Number(m.opens)) : '')
    var html = '', head = '<div class="lm-h"><span class="fi"><svg><use href="#' + icon(m.type) + '"/></svg></span><span class="ft"><b id="lm-name">' + esc(m.name) + '</b><small>' + facts + '</small></span>'
      + '<button type="button" class="lm-x" data-lmx aria-label="Close"><svg><use href="#i-x"/></svg></button></div>'
    var stLine = '<i class="' + (on ? (left < 864e5 ? 'soon' : 'on') : 'off') + '"></i>' + esc(st) + ' · ' + esc(counts)
    // under a preview the state rides in the head, one line less (Alex, 4 Dec: "more compact, minimal")
    if (lmInline) head = head.replace('</small></span>', '</small><small class="lm-st lm-st2">' + stLine + '</small></span>')
    else html += '<p class="lm-st">' + stLine + '</p>'
    if (on && m.token) html += '<div class="lm-acts"><button type="button" class="pill main" data-lmcp><svg><use href="#i-link"/></svg><span>' + w('copy') + '</span></button>'
      + '<a class="pill" href="' + esc(PAGE + m.token) + '" target="_blank" rel="noopener"><svg><use href="#i-eye"/></svg><span>' + w('lmOpen') + '</span></a>' + (lmInline ? pvTools(true, on && m.source === 'link') : '') + '</div>'
    // send it again by email, to the same people or anyone (Alex, 15 Nov): a link to all its files (roartransfer-r2 'bundle')
    if (on && m.token && m.source === 'link') html += '<div class="lm-mail"><input class="in" type="email" id="lm-mail-to" autocomplete="email" inputmode="email" placeholder="'
      + esc(lang === 'el' ? 'Στείλε με email: διευθύνσεις, με κόμμα' : 'Send by email: addresses, comma separated') + '"><button type="button" class="pill main" data-lmmail><svg><use href="#i-send"/></svg><span>' + (lang === 'el' ? 'Αποστολή' : 'Send') + '</span></button></div>'
      + (lmMailMsg ? '<p class="lm-ok' + (lmMailMsg.bad ? ' bad' : '') + '">' + esc(lmMailMsg.t) + '</p>' : '')
    // who it went to by email
    if (m.sentTo && m.sentTo.length) html += '<div class="lm-to"><span class="k">' + (lang === 'el' ? 'Στάλθηκε σε' : 'Sent to') + '</span><span class="v">'
      + m.sentTo.map(function (e) { return '<a class="to-chip" href="mailto:' + esc(e) + '">' + esc(e) + '</a>' }).join('') + '</span></div>'
    // an upload of many: its files, under the one link
    if (m.files && m.files.length > 1) html += '<ul class="lm-files">' + m.files.map(function (f) {
      return '<li><svg><use href="#' + icon(f.type) + '"/></svg><b>' + esc(f.name) + '</b><small>' + esc(sz(f.size)) + '</small></li>' }).join('') + '</ul>'
    var right = det.token === proTok(m) ? lmDet(on) : ''
    var del = on && m.source === 'link' ? '<button type="button" class="lm-del" data-lmdel><svg><use href="#i-trash"/></svg><span>' + w('stop') + '</span></button>' : ''
    // under a preview: two columns on a computer (the link and its sending | its settings and activity), one on a phone
    if (lmInline) { $('lm-card').innerHTML = lmBar(m, on, stLine, facts); return }
    $('lm-card').innerHTML = head + html + right + del
  }
  // under a preview, one small bar (Alex, 6 Dec: "not two columns, as minimal and tidy as it gets, grouped, the bar as small as it can be";
  // "take Activity out completely"): the name and its line with every action on the right; under it sending by email and two
  // pills, Expires and Password, each opening its few controls in a row under them
  var lmTab = ''
  function lmBar(m, on, stLine, facts) {
    var link = on && m.source === 'link'
    var acts = on && m.token ? '<div class="lmb-acts"><button type="button" class="pill main sm" data-lmcp><svg><use href="#i-link"/></svg><span>' + w('copy') + '</span></button>'
      + '<a class="pill sm" href="' + esc(PAGE + m.token) + '" target="_blank" rel="noopener"><svg><use href="#i-eye"/></svg><span>' + w('lmOpen') + '</span></a>' + pvTools(true, link) + '</div>' : ''
    var h = '<div class="lmb-h"><span class="fi"><svg><use href="#' + icon(m.type) + '"/></svg></span><span class="ft"><b id="lm-name">' + esc(m.name) + '</b><small>' + facts + ' · ' + stLine + '</small></span>'
      + acts + '<button type="button" class="lm-x" data-lmx aria-label="Close"><svg><use href="#i-x"/></svg></button></div>'
    var d = det.token === proTok(m) ? det.data : null
    var pills = ''
    if (on && d) {
      var exp = det.pick || new Date(d.expires).getTime()
      pills += '<button type="button" class="lmb-pill' + (lmTab === 'exp' ? ' on' : '') + '" data-lmtab="exp"><svg><use href="#i-timer"/></svg><span>' + esc(pw('expT')) + ' <b>' + esc(dayY(new Date(exp).toISOString())) + '</b></span></button>'
      if (d.bundle || d.payLock != null) pills += '<button type="button" class="lmb-pill' + (lmTab === 'sec' ? ' on' : '') + '" data-lmtab="sec"><svg><use href="#i-lock"/></svg><span>' + esc(pw('pwT')) + ' <b>' + esc(d.locked ? pw('pwHas') : pw('pwNo')) + '</b></span></button>'
    } else if (on && det.token === proTok(m) && !d) pills = '<span class="wait" aria-label="Loading"></span>'
    var mail = link && m.token ? '<div class="lm-mail lmb-mail"><input class="in" type="email" id="lm-mail-to" autocomplete="email" inputmode="email" placeholder="'
      + esc(lang === 'el' ? 'Στείλε με email: διευθύνσεις, με κόμμα' : 'Send by email: addresses, comma separated') + '"><button type="button" class="pill main sm" data-lmmail><svg><use href="#i-send"/></svg><span>' + (lang === 'el' ? 'Αποστολή' : 'Send') + '</span></button></div>' : ''
    var row = mail || pills ? '<div class="lmb-r2">' + mail + (pills ? '<div class="lmb-pills">' + pills + '</div>' : '') + '</div>' : ''
    var msg = lmMailMsg ? '<p class="lm-ok' + (lmMailMsg.bad ? ' bad' : '') + '">' + esc(lmMailMsg.t) + '</p>' : ''
    var panel = on && d && lmTab ? '<div class="lmb-panel" data-tab="' + lmTab + '">' + lmDet(on) + '</div>' : ''
    var to = m.sentTo && m.sentTo.length ? '<div class="lm-to lmb-to"><span class="k">' + (lang === 'el' ? 'Στάλθηκε σε' : 'Sent to') + '</span><span class="v">' + m.sentTo.map(function (e) { return '<a class="to-chip" href="mailto:' + esc(e) + '">' + esc(e) + '</a>' }).join('') + '</span></div>' : ''
    return h + row + msg + panel + to
  }
  // a Pro's settings for the link, in plain rows (Alex, 10 Nov: "too many lines, all mixed up; the opens folded, buttons centred")
  var lmAct = false, lmMailMsg = null
  function lmDet(on) {
    var d = det.data
    if (!d) return '<div class="lm-load"><span class="wait" aria-label="Loading"></span></div>'
    var h = ''
    if (on) {
      // fresh (Alex, 15 Nov: the date field was "awful"): the end in plain words and a row of choices, no calendar box
      var exp = det.pick || new Date(d.expires).getTime(), mx = new Date(d.max).getTime(), now = Date.now()
      var chips = [1, 3, 7, 30, 90].filter(function (n) { return n <= 7 || now + n * 864e5 <= mx + 6e4 }).map(function (n) {
        var at = now + n * 864e5, ok = at <= mx + 6e4
        var on = det.pick && Math.abs(det.pick - at) < 6e4
        return '<button type="button" class="ex-chip' + (on ? ' on' : '') + '" data-dexp="' + at + '"' + (ok ? '' : ' disabled') + '>' + (lang === 'el' ? n + (n === 1 ? ' μέρα' : ' μέρες') : n + (n === 1 ? ' day' : ' days')) + '</button>'
      }).join('') + '<button type="button" class="ex-chip' + (det.pick && Math.abs(det.pick - mx) < 6e4 ? ' on' : '') + '" data-dexp="' + mx + '">' + (lang === 'el' ? 'Μέγιστο' : 'Longest') + '</button>'
      h += '<section class="ex-card">'
        + '<div class="ex-top"><span class="ex-k">' + pw('expT') + '</span><span class="ex-v' + (det.pick ? ' new' : '') + '">' + esc(when(new Date(exp).toISOString())) + '</span></div>'
        + '<div class="ex-chips">' + chips + '</div>'
        + '<small class="ex-max">' + esc(pw('maxT')(dayY(d.max))) + (lang === 'el' ? ' · από τώρα' : ' · counted from now') + '</small>'
        + '</section>'
        + '<div class="lm-set">'
        + (d.bundle ? '<label class="lm-row pw-row"><span class="k">' + pw('pwT') + '<small>' + (d.locked ? pw('pwHas') : pw('pwNo')) + '</small></span><input class="in pw-in" type="password" id="det-pw" autocomplete="new-password" maxlength="100" placeholder="' + esc(d.locked ? pw('pwChange') : pw('pwSet')) + '"></label>' : '')
        + (d.payLock != null ? '<label class="lm-row sw-row"><span class="k">' + pw('payT') + '<small>' + (d.payLock ? pw('payOn') : pw('payOff')) + '</small></span><span class="sw' + (d.payLock ? ' on' : '') + '"><input type="checkbox" data-dpay' + (d.payLock ? ' checked' : '') + (det.busy ? ' disabled' : '') + '><i></i></span></label>' : '')
        + '</div>'
        + '<div class="lm-save" id="lm-save"' + (det.pick ? '' : ' hidden') + '><button type="button" class="pill main" data-dsave' + (det.busy ? ' disabled' : '') + '><span>' + pw('saveC') + '</span></button></div>'
        + (d.bundle && d.locked ? '<div class="sm-acts"><button type="button" class="pill sm" data-dpwoff><span>' + pw('pwOff') + '</span></button></div>' : '')
        + (det.msg ? '<p class="lm-ok">' + esc(det.msg) + '</p>' : '')
    }
    var n = d.events.length
    h += '<button type="button" class="lm-fold' + (lmAct ? ' open' : '') + '" data-lmact' + (n ? '' : ' disabled') + '><span>' + pw('actT') + ' <em>' + (n ? n : pw('noEv')) + '</em></span><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
    if (n && lmAct) h += '<ul class="lm-ev">' + d.events.map(function (x) {
      return '<li><b>' + (x.kind === 'download' ? pw('evDl') : pw('evOpen')) + '</b><span>' + when(x.at) + (x.country ? ' · ' + esc(country(x.country)) : '') + (x.device ? ' · ' + esc(x.device) : '') + '</span></li>'
    }).join('') + '</ul>'
    return h
  }
  // Save shows only once something was changed
  function lmInput(e) { if (e.target.id === 'det-pw') { var b = $('lm-save'); if (b) b.hidden = false } }
  $('lm').addEventListener('input', lmInput)
  // the frame under a preview is the same card, moved there: it answers the same way
  $('lm-card').addEventListener('input', function (e) { if (lmInline) lmInput(e) })
  $('lm-card').addEventListener('click', function (e) { if (lmInline) lmClick(e) })
  $('lm').addEventListener('click', lmClick)
  async function lmClick(e) {
    if (e.target.closest('[data-lmact]')) { lmAct = !lmAct; lmPaint(); return }
    var tb = e.target.closest('[data-lmtab]'); if (tb) { lmTab = lmTab === tb.dataset.lmtab ? '' : tb.dataset.lmtab; lmPaint(); return }
    if (e.target.closest('[data-lmmail]')) { lmMail(); return }
    var ex = e.target.closest('[data-dexp]'); if (ex && !ex.disabled) { var at = +ex.dataset.dexp; det.pick = det.pick && Math.abs(det.pick - at) < 6e4 ? 0 : at; det.msg = ''; var keepPw = $('det-pw') ? $('det-pw').value : ''; lmPaint(); if (keepPw && $('det-pw')) $('det-pw').value = keepPw; if (keepPw) { var sv = $('lm-save'); if (sv) sv.hidden = false } return }
    if (e.target.closest('[data-lmx]')) { if (lmInline) pvClose(); else lmClose(); return }
    var m = lmM(); if (!m) return
    var c = e.target.closest('[data-lmcp]'); if (c) { copy(PAGE + m.token, c, w('copied')); return }
    if (e.target.closest('[data-dsave]')) { saveDet(false); return }
    if (e.target.closest('[data-dpwoff]')) { saveDet(true); return }
    var pl = e.target.closest('[data-dpay]'); if (pl) { savePay(pl.checked); return }
    var d = e.target.closest('[data-lmdel]'); if (!d) return
    if (!await rtAsk(delAsk([m]))) return
    d.disabled = true
    try { await stopOne(m) } catch (x) { d.disabled = false; window.alert(x.message); return }
    if (lmInline) pvClose(); else lmClose()
    loadMine()
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('lm').hidden) lmClose() })
  $('mine-list').addEventListener('click', function (e) {
    if (picks) return
    var li = e.target.closest('li[data-lm]'); if (li) lmOpen(+li.dataset.n)
  })
  $('mine-list').addEventListener('keydown', function (e) {
    if (picks || (e.key !== 'Enter' && e.key !== ' ')) return
    var li = e.target.closest('li[data-lm]'); if (li) { e.preventDefault(); lmOpen(+li.dataset.n) }
  })

  // ---- a Pro's brand (Alex, 25 Oct): name, logo and backgrounds, pictures in roartransfer-brand/<their id>/ ----
  var BRAND_BUCKET = 'roartransfer-brand'
  var brandEd = null, brandSlot = ''
  function paintBrand() {
    // filled once the account's brand has come (roartransfer-pro 'me'); until then nothing can be changed
    if (!brandEd && proMe) brandEd = { name: (proMe.brand || {}).name || '', logo: (proMe.brand || {}).logo || '', bgs: ((proMe.brand || {}).bgs || []).slice(), busy: false }
    if (!brandEd) { $('pb-logo').innerHTML = $('pb-bgs').innerHTML = loading.replace(/li/g, 'span'); $('pb-save').disabled = true; return }
    $('pb-name').placeholder = pw('bName'); if (document.activeElement !== $('pb-name')) $('pb-name').value = brandEd.name
    $('pb-lt').textContent = pw('bLogo'); $('pb-bt').textContent = pw('bBgs')
    var add = function (slot, n) { return n ? '' : '<button type="button" class="add" data-badd="' + slot + '"' + (brandEd.busy ? ' disabled' : '') + '><svg><use href="#i-up"/></svg>' + pw('bAdd') + '</button>' }
    $('pb-logo').innerHTML = brandEd.logo ? '<div class="tile logo"><img src="' + esc(brandEd.logo) + '" alt=""><button type="button" class="x" data-brm="logo" aria-label="Remove"><svg><use href="#i-x"/></svg></button></div>' : add('logo', 0)
    $('pb-bgs').innerHTML = brandEd.bgs.map(function (u, n) { return '<div class="tile"><img src="' + esc(u) + '" alt="" loading="lazy"><button type="button" class="x" data-brm="' + n + '" aria-label="Remove"><svg><use href="#i-x"/></svg></button></div>' }).join('')
      + add('bg', brandEd.bgs.length >= 8)
    $('pb-save').querySelector('span').textContent = pw('save'); $('pb-save').disabled = brandEd.busy
    var bs = [brandEd.name, brandEd.logo ? pw('bLogo') : '', brandEd.bgs.length ? brandEd.bgs.length + ' ' + pw('bBgN') : ''].filter(Boolean)
    $('set-brand-n').textContent = bs.length ? bs.join(' · ') : pw('bNone')
  }
  // a picture made light enough to fill a page (Alex, 25 Oct: "up to 10 MB, then compressed a little without losing
  // much quality"): at most 2560 px on its long side as WebP at 0.86 (JPEG where the browser cannot write WebP);
  // a logo at most 1000 px and keeps its transparency. SVG and GIF go up as they are.
  function shrink(file, logo) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return Promise.resolve(file)
    return new Promise(function (ok) {
      var u = URL.createObjectURL(file), im = new Image()
      im.onload = function () {
        var max = logo ? 1000 : 1920, w0 = im.naturalWidth, h0 = im.naturalHeight, k = Math.min(1, max / Math.max(w0, h0))
        var c = document.createElement('canvas'); c.width = Math.round(w0 * k); c.height = Math.round(h0 * k)
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height)
        URL.revokeObjectURL(u)
        c.toBlob(function (b) {
          var done = function (x) { ok(x && x.size < file.size ? x : k < 1 && x ? x : file) }
          if (b && b.type === 'image/webp') return done(b)
          // no WebP writer (older Safari): JPEG for a background, PNG for a logo so it keeps its transparency
          c.toBlob(done, logo ? 'image/png' : 'image/jpeg', 0.86)
        }, 'image/webp', 0.8)
      }
      im.onerror = function () { URL.revokeObjectURL(u); ok(file) }
      im.src = u
    })
  }
  async function upPic(file, folder, logo) {
    if (file.size > 10 * 1024 * 1024) throw new Error(pw('bBig'))
    // pictures only, never SVG (it can carry code; security check, Alex 26 Oct)
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type || '')) throw new Error(lang === 'el' ? 'Βάλε εικόνα JPG, PNG, WebP ή GIF.' : 'Use a JPG, PNG, WebP or GIF picture.')
    file = await shrink(file, logo)
    var ext = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif' }[file.type] || 'jpg'
    var path = folder + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext
    var r = await sb.storage.from(BRAND_BUCKET).upload(path, file, { contentType: file.type || 'image/jpeg', upsert: false })
    if (r.error) throw new Error(r.error.message)
    return sb.storage.from(BRAND_BUCKET).getPublicUrl(path).data.publicUrl
  }
  $('pb-logo').addEventListener('click', brandClick); $('pb-bgs').addEventListener('click', brandClick)
  function brandClick(e) {
    var a = e.target.closest('[data-badd]'), x = e.target.closest('[data-brm]')
    if (a) { brandSlot = a.dataset.badd; $('pb-file').click() }
    if (x) { if (x.dataset.brm === 'logo') brandEd.logo = ''; else brandEd.bgs.splice(+x.dataset.brm, 1); paintBrand() }
  }
  $('pb-file').addEventListener('change', async function (e) {
    var f = e.target.files && e.target.files[0]; e.target.value = ''
    if (!f || !user) return
    $('pb-err').hidden = true; brandEd.busy = true; paintBrand()
    try { var u = await upPic(f, user.id, brandSlot === 'logo'); if (brandSlot === 'logo') brandEd.logo = u; else brandEd.bgs.push(u) } catch (x) { $('pb-err').textContent = x.message; $('pb-err').hidden = false }
    brandEd.busy = false; paintBrand()
  })
  $('pb-name').addEventListener('input', function () { brandEd.name = $('pb-name').value; $('pb-ok').hidden = true })
  $('pb-save').addEventListener('click', function () {
    $('pb-err').hidden = true; $('pb-ok').hidden = true; brandEd.busy = true; paintBrand()
    proCall({ action: 'brand', name: brandEd.name, logo: brandEd.logo, bgs: brandEd.bgs }).then(function (d) {
      brandEd.busy = false; if (proMe) proMe.brand = d.brand; paintBrand(); $('pb-ok').textContent = pw('bSaved'); $('pb-ok').hidden = false
    }).catch(function (x) { brandEd.busy = false; paintBrand(); $('pb-err').textContent = x.message; $('pb-err').hidden = false })
  })

  // ---- Brand (Alex, 27 Nov: "a tab after Drive for the company: colours, background, logos, all customizable; their
  // own RoarTransfer in their brand and what they send in their colours and logos"). A Pro's whole look in one page:
  // name and logo, a colour, how solid the glass is, the face of the titles, up to 8 backgrounds, and whether their own
  // RoarTransfer wears it too. A live preview of a link's page stands beside it. Saved through roartransfer-pro 'brand'
  // (brand_style, supabase/transfer-brand-style.sql); roar-transfer-get gives it to every page their links open. ----
  var BR_COLS = ['#d40000', '#ff5a1f', '#f5a300', '#2fbf71', '#0fb5a5', '#1e8bff', '#4f5bff', '#9b4dff', '#ff3d8b', '#e8e8e8']
  var brSub = 'brand' // the part of My Brand open (Alex, 5 Dec: version A, inside Settings)
  var br = null // the page's working copy: { name, logo, bgs, style: { accent, glass, font, self }, busy, msg, err, slot }
  var BRW = {
    en: { title: 'Your <b>brand</b>.', sub: 'How your company looks on every page people open from your links, and on your own RoarTransfer if you like.',
      who: 'Company', name: 'Company name', logo: 'Logo', addLogo: 'Add logo', col: 'Colour', own: 'Your own colour', card: 'Glass', clear: 'Clear', solid: 'Solid',
      font: 'Titles', bgs: 'Backgrounds', bgsN: 'Up to 8 pictures, one shown at a time.', add: 'Add', mineT: 'My RoarTransfer in my brand', mineN: 'Your own pages wear your colour, logo and backgrounds too.',
      save: 'Save', saved: 'Saved. Your links show it now.', reset: 'Reset the look', pv: 'What people see', pvFrom: function (n) { return n + ' sent you' }, pvFiles: '3 files · 2.4 GB',
      pvDl: 'Download all', pvExp: 'Expires in 7 days', big: 'Up to 10 MB a picture.', proOnly: 'Brand is part of Pro.',
      back: 'Settings', stu: 'Studio', stuN: 'The same name and logo head your Studio links, playlists and Finals.', banner: 'Wide banner', addBanner: 'Add banner',
      bd: 'Background of your Studio pages', addBd: 'Add background', look: 'Look of the site', lookN: 'The picture behind your Studio pages, on this device.',
      sBrand: 'Logo & colours', sBgs: 'Backgrounds', sSite: 'Site look', bannerN: 'A wide picture on top of your shared Studio pages.', bgsN2: 'Shown behind your links and your Studio pages, one at a time.', set: 'Settings', tAcc: 'Account', tBrand: 'My Brand', tTr: 'Transfers', tMail: 'Emails', tSto: 'Storage', tAbt: 'About', resetS: 'Reset',
      resetAll: 'Reset my brand', resetQ: 'Put your whole brand back as it started? Colour, glass, titles, logo, backgrounds, banner and the look of the site go back to RoarTransfer\'s own. Your company name stays.', resetDone: 'Your brand is back to RoarTransfer\'s own.' },
    el: { title: 'Το <b>brand</b> σου.', sub: 'Πώς φαίνεται η εταιρεία σου σε κάθε σελίδα που ανοίγουν από τα link σου, και στο δικό σου RoarTransfer αν θες.',
      who: 'Εταιρεία', name: 'Όνομα εταιρείας', logo: 'Λογότυπο', addLogo: 'Βάλε λογότυπο', col: 'Χρώμα', own: 'Δικό σου χρώμα', card: 'Γυαλί', clear: 'Διάφανο', solid: 'Συμπαγές',
      font: 'Τίτλοι', bgs: 'Φόντα', bgsN: 'Μέχρι 8 εικόνες, μία κάθε φορά.', add: 'Προσθήκη', mineT: 'Το RoarTransfer μου στο brand μου', mineN: 'Και οι δικές σου σελίδες παίρνουν το χρώμα, το λογότυπο και τα φόντα σου.',
      save: 'Αποθήκευση', saved: 'Αποθηκεύτηκε. Τα link σου το δείχνουν ήδη.', reset: 'Επαναφορά εμφάνισης', pv: 'Τι βλέπουν οι άλλοι', pvFrom: function (n) { return n + ' σου έστειλε' }, pvFiles: '3 αρχεία · 2.4 GB',
      pvDl: 'Λήψη όλων', pvExp: 'Λήγει σε 7 μέρες', big: 'Μέχρι 10 MB η εικόνα.', proOnly: 'Το brand είναι μέρος του Pro.',
      back: 'Ρυθμίσεις', stu: 'Studio', stuN: 'Το ίδιο όνομα και λογότυπο μπαίνουν πάνω στα link, τα playlist και τα Finals του Studio.', banner: 'Φαρδύ banner', addBanner: 'Βάλε banner',
      bd: 'Φόντο των σελίδων του Studio', addBd: 'Βάλε φόντο', look: 'Εμφάνιση του site', lookN: 'Η εικόνα πίσω από τις σελίδες του Studio σου, σε αυτή τη συσκευή.',
      sBrand: 'Λογότυπο & χρώματα', sBgs: 'Φόντα', sSite: 'Εμφάνιση', bannerN: 'Μια φαρδιά εικόνα πάνω στις σελίδες του Studio που μοιράζεσαι.', bgsN2: 'Πίσω από τα link σου και τις σελίδες του Studio, μία κάθε φορά.', set: 'Ρυθμίσεις', tAcc: 'Λογαριασμός', tBrand: 'My Brand', tTr: 'Μεταφορές', tMail: 'Emails', tSto: 'Χώρος', tAbt: 'Σχετικά', resetS: 'Επαναφορά',
      resetAll: 'Επαναφορά brand', resetQ: 'Να γυρίσει όλο το brand σου όπως ήταν στην αρχή; Χρώμα, γυαλί, τίτλοι, λογότυπο, φόντα, banner και η εμφάνιση του site γυρνούν στα αρχικά του RoarTransfer. Το όνομα της εταιρείας μένει.', resetDone: 'Το brand σου γύρισε στα αρχικά του RoarTransfer.' }
  }
  function bw(k) { return (BRW[lang] || BRW.en)[k] }
  // titles' faces for a brand, only ones with Greek (Alex, 6 Dec: "keep them all"; Jost's Greek is Commissioner's)
  var BR_FONTS = [
    ['jost', 'Jost', "'Jost RoarMe', Jost, Futura, var(--sans)", ''],
    ['inter', 'Inter', "'Inter', var(--sans)", 'Inter:wght@400;500;600;700'],
    ['manrope', 'Manrope', "'Manrope', var(--sans)", 'Manrope:wght@400;500;600;700'],
    ['commissioner', 'Commissioner', "'Commissioner', var(--sans)", 'Commissioner:wght@400;500;600;700'],
    ['geologica', 'Geologica', "'Geologica', var(--sans)", 'Geologica:wght@400;500;600;700'],
    ['didact', 'Didact Gothic', "'Didact Gothic', var(--sans)", 'Didact+Gothic'],
    ['ubuntu', 'Ubuntu', "'Ubuntu', var(--sans)", 'Ubuntu:wght@400;500;700'],
    ['fira', 'Fira Sans', "'Fira Sans', var(--sans)", 'Fira+Sans:wght@400;500;600;700'],
    ['plex', 'IBM Plex Sans', "'IBM Plex Sans', var(--sans)", 'IBM+Plex+Sans:wght@400;500;600;700'],
    ['advent', 'Advent Pro', "'Advent Pro', var(--sans)", 'Advent+Pro:wght@400;500;600;700'],
    ['jura', 'Jura', "'Jura', var(--sans)", 'Jura:wght@400;500;600;700'],
    ['comfortaa', 'Comfortaa', "'Comfortaa', var(--sans)", 'Comfortaa:wght@400;500;600;700'],
    ['ysabeau', 'Ysabeau Infant', "'Ysabeau Infant', var(--sans)", 'Ysabeau+Infant:wght@400;500;600;700'],
    ['literata', 'Literata', "'Literata', Georgia, serif", 'Literata:wght@400;500;600;700'],
    ['garamond', 'EB Garamond', "'EB Garamond', Georgia, serif", 'EB+Garamond:wght@400;500;600;700'],
    ['didot', 'GFS Didot', "'GFS Didot', Georgia, serif", 'GFS+Didot'],
    ['neohellenic', 'GFS Neohellenic', "'GFS Neohellenic', Georgia, serif", 'GFS+Neohellenic:wght@400;700'],
    ['piazzolla', 'Piazzolla', "'Piazzolla', Georgia, serif", 'Piazzolla:wght@400;500;600;700'],
    ['slab', 'Roboto Slab', "'Roboto Slab', Georgia, serif", 'Roboto+Slab:wght@400;500;600;700'],
    ['sans', 'Sans', 'var(--sans)', ''],
    ['serif', 'Serif', "Georgia, 'Times New Roman', serif", '']
  ]
  var FONT_OF = {}, FONT_GF = {}
  BR_FONTS.forEach(function (f) { FONT_OF[f[0]] = f[2]; if (f[3]) FONT_GF[f[0]] = f[3] })
  // a brand's face is fetched only when it is worn or offered (one stylesheet per set of faces)
  var fontsIn = {}
  function loadFonts(keys) {
    var need = keys.filter(function (k) { return FONT_GF[k] && !fontsIn[k] }); if (!need.length) return
    need.forEach(function (k) { fontsIn[k] = 1 })
    var lk = document.createElement('link'); lk.rel = 'stylesheet'
    lk.href = 'https://fonts.googleapis.com/css2?' + need.map(function (k) { return 'family=' + FONT_GF[k] }).join('&') + '&display=swap'
    document.head.appendChild(lk)
  }
  function hexRgb(h) { var m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return null; var n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] }
  function lumOf(rgb) { var f = function (c) { c /= 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4) }; return .2126 * f(rgb[0]) + .7152 * f(rgb[1]) + .0722 * f(rgb[2]) }
  // a look on an element: the colour (and a lighter one for words and rings), the words on it, the glass, the titles' face
  function lookVars(st) {
    var v = {}, rgb = hexRgb(st && st.accent)
    if (rgb) {
      var hi = rgb.map(function (c) { return Math.round(c + (255 - c) * .22) })
      v['--red'] = st.accent; v['--red-hi'] = 'rgb(' + hi.join(',') + ')'; v['--acc-rgb'] = rgb.join(','); v['--on-acc'] = lumOf(rgb) > .55 ? '#15171b' : '#fff'
    }
    if (st && st.glass != null) { var g = Math.max(0, Math.min(100, Number(st.glass))) / 100; v['--card-a1'] = (.12 + g * .78).toFixed(2); v['--card-a2'] = (.2 + g * .76).toFixed(2) }
    if (st && FONT_OF[st.font]) { v['--disp'] = FONT_OF[st.font]; loadFonts([st.font]) }
    return v
  }
  var worn = []
  function wearLook(st) {
    var root = document.documentElement
    worn.forEach(function (k) { root.style.removeProperty(k) }); worn = []
    var v = lookVars(st || {})
    Object.keys(v).forEach(function (k) { root.style.setProperty(k, v[k]); worn.push(k) })
    root.classList.toggle('branded', !!(st && st.accent))
    root.classList.toggle('glassed', !!(st && st.glass != null))
  }
  // their own RoarTransfer in their brand: the look, their logo beside the mark, one of their backgrounds
  var ownKept = false   // last time's own look is on the page until the account's answer comes
  function wearOwn() {
    if (getting || dropping) return
    if (ownKept && user && (!proMe || !proKnown)) return   // both answers (the brand, and Pro) before last time's look is judged
    var b = proMe && proMe.brand, on = !!(b && b.style && b.style.self && isProNow())
    wearLook(on ? b.style : null)
    var lg = $('own-logo')
    lg.hidden = !(on && b.logo); if (on && b.logo && lg.getAttribute('src') !== b.logo) lg.src = b.logo
    if (on && b.bgs && b.bgs.length && !wearOwn.bg) { wearOwn.bg = true; var ob1 = pick(b.bgs); setBg(ob1); try { localStorage.setItem('rt-own-bg', ob1) } catch (e) {} }   // remembered, so the next visit shows another
    // kept for the next visit, so the page opens in this look and picture at once instead of changing a moment later (Alex, 2 Dec: "something loads and loads again")
    if (proMe && proKnown) try { if (on) localStorage.setItem('rt-own', JSON.stringify({ style: b.style, logo: b.logo || '', bgs: b.bgs || [] })); else localStorage.removeItem('rt-own') } catch (e) {}
  }
  function brandOk() { if (isProNow()) return true; if (proKnown) return false; try { return !!JSON.parse(localStorage.getItem('rt-nav') || '{}').b } catch (e) { return false } }
  function brFrom(kept) {
    var b = kept || (proMe && proMe.brand) || {}
    try { if (!kept && proMe && proMe.brand) localStorage.setItem('rt-brandc', JSON.stringify(proMe.brand)) } catch (e) {}
    var st = b.style || {}
    br = { name: b.name || '', logo: b.logo || '', bgs: (b.bgs || []).slice(), style: { accent: st.accent || '', glass: st.glass != null ? st.glass : null, font: st.font || '', self: !!st.self }, busy: false, msg: '', err: '', stu: null, kept: !!kept }
    // My Brand is one place for RoarTransfer and Studio (Alex, 3 Dec): the studio's banner and page background come in too
    if (user) sb.from('roarstudio_studios').select('*').eq('owner', user.id).maybeSingle().then(function (r) { if (!br) return; br.stu = r.data || { owner: user.id }; if (br.stu.backdrop && br.bgs.indexOf(br.stu.backdrop) < 0 && br.bgs.length < 8) br.bgs.push(br.stu.backdrop); if (!br.name && br.stu.name) br.name = br.stu.name; if (!br.logo && br.stu.logo) br.logo = br.stu.logo; paintBrandPage() })
  }
  var SITE_BGS = [['rt', 'RoarTransfer', 'stills/salon.webp'], ['waves', 'Waves', 'studio/bg-waves-s.webp'], ['city', 'Spectrum', 'studio/bg-city-s.webp'], ['fibre', 'Fibre', 'studio/bg-fibre-s.webp'], ['studio', 'Studio', 'studio/bg-studio-s.webp'], ['desk', 'Desk', 'studio/bg.webp'], ['none', 'None', '']]
  function siteBg() { try { return localStorage.getItem('rs-bg') || 'rt' } catch (e) { return 'rt' } }
  function brPreview() {
    var st = br.style, v = lookVars(st), css = Object.keys(v).map(function (k) { return k + ':' + v[k] }).join(';')
    var bg = br.bgs[0] || (onBgs()[0] && onBgs()[0].url) || ''
    var nm = br.name || (user && user.email ? user.email.split('@')[0] : 'Studio')
    return '<div class="brp" style="' + esc(css) + '">'
      + (bg ? '<img class="brp-bg" src="' + esc(bg) + '" alt="">' : '') + '<i class="brp-veil"></i>'
      + '<div class="brp-card">'
      + '<div class="brp-top">' + (br.logo ? '<img src="' + esc(br.logo) + '" alt="">' : '<b>' + esc(nm) + '</b>') + '</div>'
      + '<small class="brp-from' + (br.logo ? ' near' : '') + '">' + subHtml(w('gFrom')(nm)) + '</small>'
      + '<b class="brp-h">Night Ferry</b>'
      + '<span class="brp-row"><i></i><span><b>Final grade v2.mov</b><small>' + esc(bw('pvFiles')) + '</small></span></span>'
      + '<span class="brp-exp">' + esc(bw('pvExp')) + '</span>'
      + '<span class="brp-go">' + esc(bw('pvDl')) + '</span>'
      + '</div></div>'
  }
  function paintBrandPage() {
    var ok = brandOk()
    if (proKnown || (!user && !hope)) $('tab-brand').hidden = !ok   // as last time until Pro is known
    navKeep(); tabLens()
    if (tab !== 'brand') return
    var box = $('v-brand')
    if (!ok) { box.innerHTML = '<p class="empty">' + esc(bw('proOnly')) + '</p>'; return }
    if (br && br.kept && proMe && !br.touched) br = null
    if (!br) { var kb = null; try { kb = JSON.parse(localStorage.getItem('rt-brandc') || 'null') } catch (e) {} if (!proMe && !kb) { box.innerHTML = '<span class="wait" aria-label="Loading"></span>'; return } brFrom(proMe ? null : kb) }
    var st = br.style, cur = (st.accent || '#d40000').toLowerCase()
    var sw = BR_COLS.map(function (c) { return '<button type="button" class="br-sw' + (c === cur ? ' on' : '') + '" data-col="' + c + '" style="--c:' + c + '" aria-label="' + c + '"></button>' }).join('')
      + '<label class="br-sw any' + (BR_COLS.indexOf(cur) < 0 ? ' on' : '') + '" title="' + esc(bw('own')) + '" style="--c:' + cur + '"><input type="color" id="br-any" value="' + esc(cur) + '"></label>'
    var g = st.glass != null ? st.glass : 30
    loadFonts(Object.keys(FONT_GF)); var fonts = BR_FONTS.map(function (f) { return '<button type="button" class="br-font' + ((st.font || 'jost') === f[0] ? ' on' : '') + '" data-font="' + f[0] + '" title="' + esc(f[1]) + '"><b style="font-family:' + esc(f[2]) + '">Aa Αα</b><small>' + esc(f[1]) + '</small></button>' }).join('')
    var tiles = br.bgs.map(function (u, n) { return '<div class="br-tile"><img src="' + esc(u) + '" alt="" loading="lazy"><button type="button" class="br-x" data-brx="' + n + '" aria-label="Remove"><svg><use href="#i-x"/></svg></button></div>' }).join('')
      + (br.bgs.length < 8 ? '<button type="button" class="br-add" data-bradd="bg"' + (br.busy ? ' disabled' : '') + '><svg><use href="#i-up"/></svg><span>' + esc(bw('add')) + '</span></button>' : '')
    var keepName = document.activeElement && document.activeElement.id === 'br-name'
    var su = br.stu || {}, sbg = siteBg()
    var pic = function (u, slot, addWord) { return u ? '<div class="br-tile wide"><img src="' + esc(u) + '" alt=""><button type="button" class="br-x" data-brx="' + slot + '" aria-label="Remove"><svg><use href="#i-x"/></svg></button></div>' : '<button type="button" class="br-add wide" data-bradd="' + slot + '"' + (br.busy ? ' disabled' : '') + '><svg><use href="#i-up"/></svg><span>' + esc(addWord) + '</span></button>' }
    var stuBox = '<section class="br-box"><h3>' + esc(bw('stu')) + '</h3><small class="br-note">' + esc(bw('stuN')) + '</small>'
      + '<div class="br-two"><div><small>' + esc(bw('banner')) + '</small>' + pic(su.banner, 'banner', bw('addBanner')) + '</div><div><small>' + esc(bw('bd')) + '</small>' + pic(su.backdrop, 'backdrop', bw('addBd')) + '</div></div></section>'
    var lookBox = '<section class="br-box"><h3>' + esc(bw('look')) + '</h3><small class="br-note">' + esc(bw('lookN')) + '</small><div class="br-looks">'
      + SITE_BGS.map(function (b) { return '<button type="button" class="br-look' + (sbg === b[0] ? ' on' : '') + '" data-sbg="' + b[0] + '"' + (b[2] ? ' style="background-image:url(\'' + b[2] + '\')"' : '') + '><span>' + b[1] + '</span></button>' }).join('') + '</div></section>'
    // My Brand is a tab of Settings (Alex, 5 Dec): Settings' own frame, title and row of tabs, then version A of the sample:
    // the parts as tabs at the left with the chosen one under them, the preview of a link at the right, Save and Reset on top
    // one brand (Alex, 5 Dec: "there is one brand, not a Studio brand"): name, logo, banner, colour, glass and titles in one tab;
    // the backgrounds serve the links and Studio's pages alike; the look of the site
    var parts = {
      brand: '<section class="br-box"><h3>' + esc(bw('who')) + '</h3>'
        + '<input class="in" id="br-name" maxlength="80" autocomplete="off" placeholder="' + esc(bw('name')) + '" value="' + esc(br.name) + '">'
        + '<div class="br-logo">' + (br.logo ? '<div class="br-tile logo"><img src="' + esc(br.logo) + '" alt=""><button type="button" class="br-x" data-brx="logo" aria-label="Remove"><svg><use href="#i-x"/></svg></button></div>'
          : '<button type="button" class="br-add wide" data-bradd="logo"' + (br.busy ? ' disabled' : '') + '><svg><use href="#i-up"/></svg><span>' + esc(bw('addLogo')) + '</span></button>') + '<small>' + esc(bw('logo')) + ' · PNG, JPG, WebP · ' + esc(bw('big')) + '</small></div>'
        + '<div class="br-logo">' + pic(su.banner, 'banner', bw('addBanner')) + '<small>' + esc(bw('banner')) + ' · ' + esc(bw('bannerN')) + '</small></div></section>'
        + '<section class="br-box"><h3>' + esc(bw('col')) + '</h3><div class="br-sws">' + sw + '</div></section>'
        + '<section class="br-box"><h3>' + esc(bw('card')) + '</h3><div class="br-range"><small>' + esc(bw('clear')) + '</small><input type="range" id="br-glass" min="0" max="100" step="1" value="' + g + '"><small>' + esc(bw('solid')) + '</small></div></section>'
        + '<section class="br-box"><h3>' + esc(bw('font')) + '</h3><div class="br-fonts">' + fonts + '</div></section>',
      bgs: '<section class="br-box"><h3>' + esc(bw('bgs')) + ' <em>' + br.bgs.length + '/8</em></h3><small class="br-note">' + esc(bw('bgsN2')) + '</small><div class="br-bgs">' + tiles + '</div></section>',
      site: lookBox + '<label class="br-box br-mine"><span><b>' + esc(bw('mineT')) + '</b><small>' + esc(bw('mineN')) + '</small></span><span class="sw' + (st.self ? ' on' : '') + '"><input type="checkbox" id="br-self"' + (st.self ? ' checked' : '') + '><i></i></span></label>'
    }
    if (!parts[brSub]) brSub = 'brand'
    var subs = [['brand', 'sBrand'], ['bgs', 'sBgs'], ['site', 'sSite']].map(function (x) { return '<button type="button" data-brsub="' + x[0] + '"' + (brSub === x[0] ? ' class="on"' : '') + '>' + esc(bw(x[1])) + '</button>' }).join('')
    var stabs = [['acc', 'tAcc'], ['brand', 'tBrand'], ['tr', 'tTr'], ['mail', 'tMail']].map(function (x) { return x[0] === 'brand' ? '<span class="on" aria-current="page">' + esc(bw(x[1])) + '</span>' : '<a href="/studio/#settings/' + x[0] + '">' + esc(bw(x[1])) + '</a>' }).join('')
    box.innerHTML = '<div class="bset"><div class="bset-top"><h1 class="bset-h">' + esc(bw('set')) + '</h1><div class="bset-save"><button type="button" class="pill sm" id="br-reset">' + esc(bw('resetS')) + '</button><button type="button" class="pill main sm" id="br-save"' + (br.busy ? ' disabled' : '') + '><span>' + esc(bw('save')) + '</span></button></div></div>'
      + '<div class="bset-tw"><nav class="bset-tabs">' + stabs + '</nav></div>'
      + '<div class="bset-body"><div class="bset-ed"><div class="bset-tw sub"><div class="bset-subs">' + subs + '</div></div><div class="bset-scroll">' + parts[brSub]
      + (br.err ? '<p class="err">' + esc(br.err) + '</p>' : '') + (br.msg ? '<p class="note ok">' + esc(br.msg) + '</p>' : '') + '</div></div>'
      + '<aside class="br-pv"><span class="br-pvk">' + esc(bw('pv')) + '</span>' + brPreview() + '</aside></div></div>'
    if (keepName) { var f = $('br-name'); f.focus(); f.setSelectionRange(f.value.length, f.value.length) }
  }
  // only the preview changes while a slider or the name moves (the page is not drawn again under the finger)
  function brPv() { var a = document.querySelector('#v-brand .br-pv'); if (a) a.innerHTML = '<span class="br-pvk">' + esc(bw('pv')) + '</span>' + brPreview() }
  ;['input', 'click', 'change'].forEach(function (k) { $('v-brand').addEventListener(k, function (e) { if (br && e.target.closest && e.target.closest('.bset-body, .bset-save')) br.touched = true }, true) })
  $('v-brand').addEventListener('input', function (e) {
    if (!br) return
    if (e.target.id === 'br-name') { br.name = e.target.value; br.msg = ''; brPv() }
    if (e.target.id === 'br-glass') { br.style.glass = Number(e.target.value); br.msg = ''; brPv() }
    if (e.target.id === 'br-any') { br.style.accent = e.target.value.toLowerCase(); br.msg = ''; brPv(); var l = e.target.parentNode; l.style.setProperty('--c', e.target.value) }
  })
  $('v-brand').addEventListener('change', function (e) {
    if (!br) return
    if (e.target.id === 'br-any') paintBrandPage()
    if (e.target.id === 'br-self') { br.style.self = e.target.checked; br.msg = ''; paintBrandPage() }
  })
  $('v-brand').addEventListener('click', async function (e) {
    if (!br) return
    var sb = e.target.closest('[data-brsub]'); if (sb) { if (sb.dataset.brsub === brSub) return; brSub = sb.dataset.brsub; paintBrandPage(); var sc = document.querySelector('#v-brand .bset-scroll'); if (sc) { sc.scrollTop = 0; if (window.rtSlide) rtSlide(sc) } return }
    var c = e.target.closest('[data-col]'); if (c) { br.style.accent = c.dataset.col === '#d40000' ? '' : c.dataset.col; br.msg = ''; paintBrandPage(); return }
    var f = e.target.closest('[data-font]'); if (f) { br.style.font = f.dataset.font === 'jost' ? '' : f.dataset.font; br.msg = ''; paintBrandPage(); return }
    var a = e.target.closest('[data-bradd]'); if (a) { br.slot = a.dataset.bradd; $('br-file').click(); return }
    var x = e.target.closest('[data-brx]'); if (x) { var k = x.dataset.brx; if (k === 'logo') br.logo = ''; else if (k === 'banner' || k === 'backdrop') { br.stu = br.stu || {}; br.stu[k] = null } else br.bgs.splice(+k, 1); br.msg = ''; paintBrandPage(); return }
    var lk = e.target.closest('[data-sbg]'); if (lk) { try { localStorage.setItem('rs-bg', lk.dataset.sbg) } catch (er) {} paintBrandPage(); return }
    if (e.target.closest('#br-reset')) {
      if (!await rtAsk(bw('resetQ'))) return
      br.style = { accent: '', glass: null, font: '', self: false }; br.logo = ''; br.bgs = []; br.stu = br.stu || {}; br.stu.banner = null; br.stu.backdrop = null; br.stu.logo = null
      try { localStorage.setItem('rs-bg', 'rt') } catch (er) {}
      brSave(bw('resetDone')); return
    }
    if (e.target.closest('#br-save')) brSave()
  })
  $('br-file').addEventListener('change', async function (e) {
    var file = e.target.files && e.target.files[0]; e.target.value = ''
    if (!file || !user || !br) return
    br.busy = true; br.err = ''; paintBrandPage()
    try { var u = await upPic(file, user.id, br.slot === 'logo'); if (br.slot === 'logo') br.logo = u; else if (br.slot === 'banner' || br.slot === 'backdrop') { br.stu = br.stu || {}; br.stu[br.slot] = u } else br.bgs.push(u) } catch (x) { br.err = x.message }
    br.busy = false; paintBrandPage()
  })
  function brSave(doneMsg) {
    br.busy = true; br.err = ''; br.msg = ''; paintBrandPage()
    if (user && br.stu) {
      var row = Object.assign({}, br.stu, { owner: user.id, name: br.name, logo: br.logo || null, backdrop: br.bgs[0] || null, updated_at: new Date().toISOString() })
      sb.from('roarstudio_studios').upsert(row).then(function (q) { if (!q.error && br) br.stu = row })
    }
    var st = br.style, style = {}
    if (st.accent) style.accent = st.accent
    if (st.glass != null) style.glass = st.glass
    if (st.font) style.font = st.font
    if (st.self) style.self = true
    proCall({ action: 'brand', name: br.name, logo: br.logo, bgs: br.bgs, style: style }).then(function (d) {
      br.busy = false; br.msg = typeof doneMsg === 'string' ? doneMsg : bw('saved')
      if (proMe) proMe.brand = d.brand
      brandEd = null; wearOwn.bg = false; wearOwn(); paintBrandPage()
    }).catch(function (x) { br.busy = false; br.err = x.message; paintBrandPage() })
  }

  // ---- the glass that slides to the chosen tab or option (as in RoarMe's Lens), on every row of choices ----
  function lens(el) {
    el.classList.add('lens')
    var put = function () {
      // classes change only when they must: touching them otherwise wakes this observer again, without end
      var on = el.querySelector(':scope > .on')
      if (!on || !on.offsetWidth) { if (el.classList.contains('lens-on')) el.classList.remove('lens-on'); return }
      el.style.setProperty('--lx', on.offsetLeft + 'px'); el.style.setProperty('--ly', on.offsetTop + 'px')
      el.style.setProperty('--lw', on.offsetWidth + 'px'); el.style.setProperty('--lh', on.offsetHeight + 'px')
      if (!el.classList.contains('lens-on')) el.classList.add('lens-on')
      // it slides only once it has a place: the first time it simply appears there
      if (!el.classList.contains('lens-go')) requestAnimationFrame(function () { el.classList.add('lens-go') })
    }
    new MutationObserver(function (l) { if (l.some(function (m) { return m.target !== el })) put() }).observe(el, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] })
    try { var ro = new ResizeObserver(put); ro.observe(el); [].forEach.call(el.children, function (c) { ro.observe(c) }) } catch (e) {}
    put()
  }
  document.querySelectorAll('.seg, .tabs, .lang').forEach(lens)

  // ---- the backgrounds (Alex, 20 Oct: his own pictures; since 25 Oct chosen in Admin > Backgrounds) ----
  // a link's or a Receive-files page waits to know whose it is, so a Pro's own backgrounds show from the start
  var siteBgs = null, bgSet = false, bgWait = getting || dropping
  // the site's pictures that are on (Alex, 6 Dec: a picture can be turned off in Admin without deleting it)
  function onBgs() { return (siteBgs || []).filter(function (b) { return !b.off }) }
  // a phone shows only the middle of a picture: it gets a narrow copy of it, about a third of the weight (Alex, 3 Dec: "as light as it gets")
  function mobBg(u) { return u }  // the phone copies were too soft (Alex, 4 Dec): every device takes the full picture again
  function setBg(u) {
    if (!u) return
    u = mobBg(u)
    bgSet = true
    // within a visit (another tab of the site, back from Studio or Settings, a refresh) the picture is simply there: no fade from black again (Alex, 2 Dec: "as one page, the background does not refresh")
    try { if (sessionStorage.getItem('rt-bg-seen')) document.documentElement.classList.add('bg-now'); sessionStorage.setItem('rt-bg-seen', '1') } catch (e) {}
    var im = $('bg-img')
    if (im.getAttribute('src') === u) return
    // the new picture fades in over the old one instead of the page going dark between them
    var was = im.getAttribute('src')
    if (was) { var old = im.cloneNode(); old.removeAttribute('id'); old.style.cssText = 'position:absolute;inset:0;opacity:1;transform:none'; $('bg').insertBefore(old, im); setTimeout(function () { old.remove() }, 1200) }
    $('bg').classList.remove('on')
    im.onload = function () { requestAnimationFrame(function () { $('bg').classList.add('on') }); bgBlur(u) }
    im.src = u
  }
  // "painted glass" (Alex, 5 Dec, F of the frames sample): My files' two frames show a blurred copy of the background,
  // made once here on a small canvas, instead of the browser blurring what lies behind them on every frame
  function bgBlur(u) {
    var src = new Image(); src.crossOrigin = 'anonymous'; src.decoding = 'async'
    src.onload = function () {
      try {
        var w = src.naturalWidth, h = src.naturalHeight; if (!w || !h) return
        var step = function (from, tw) { var c = document.createElement('canvas'); c.width = tw; c.height = Math.max(1, Math.round(tw * h / w)); var x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, c.width, c.height); return c }
        var c = step(step(step(step(src, 240), 72), 32), 20)
        c = step(step(step(step(c, 40), 96), 256), 640)
        var url = c.toDataURL('image/jpeg', .8); if (window.rtKeepBgb) rtKeepBgb(u, url)
        document.documentElement.style.setProperty('--bgb', 'url(' + url + ')')
        var de = document.documentElement
        if (!de.classList.contains('has-bgb')) requestAnimationFrame(function () { de.classList.add('has-bgb'); setTimeout(function () { de.classList.add('bgb-done') }, 700) })
      } catch (e) { document.documentElement.classList.remove('has-bgb', 'bgb-done') }
    }
    src.onerror = function () { document.documentElement.classList.remove('has-bgb', 'bgb-done') }
    src.src = u
  }
  var pick = function (l) { return l && l.length ? l[Math.floor(Math.random() * l.length)] : '' }
  // one picture for the whole visit (Alex, 25 Oct: a new one on every page made each change of page jolt), and the
  // list kept from last time so the picture is there at once instead of after the list has come
  // (Alex, 25 Oct, later: "it got stuck on one background"): the same picture only when coming from another page of
  // the site; a new visit or a reload picks again, never the one shown last
  var held = '', last = ''
  try {
    last = sessionStorage.getItem('rt-bg') || ''
    var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {}
    var fromSite = /^https?:\/\/(www\.)?roartransfer\.com\//.test(document.referrer || '') && nav.type !== 'reload'
    if (fromSite) held = last
  } catch (e) {}
  function siteBg() {
    var l = onBgs().length ? onBgs().map(function (b) { return b.url }) : STILLS.map(function (x) { return 'stills/' + x.f })
    if (held && l.indexOf(held) >= 0) return held
    var other = l.filter(function (u) { return u !== last })
    held = pick(other.length ? other : l)
    try { sessionStorage.setItem('rt-bg', held) } catch (e) {}
    return held
  }
  try { var kept = JSON.parse(localStorage.getItem('rt-bgs') || 'null'); if (Array.isArray(kept) && kept.length) siteBgs = kept } catch (e) {}
  // who sent it, then "sent you" under it; THEMADLIONS written as its wordmark, MAD bold (Alex, 29 Nov)
  function subHtml(t) {
    var i = t.indexOf('\n'), first = i < 0 ? t : t.slice(0, i)
    return /^themadlions$/i.test(first.trim()) ? '<span class="gs-tml">THE<b>MAD</b>LIONS</span>' + esc(i < 0 ? '' : t.slice(i)) : esc(t)
  }
  function subSet(t) { $('get-sub').innerHTML = subHtml(t) }
  function useBrand(brand, where) {
    var b = brand || null
    // the sender's look (Brand, 27 Nov): their colour, glass and titles on the page their link opens
    wearLook(b && b.style ? b.style : null)
    $(where + '-brand').hidden = !b || !(b.logo || b.name)
    if (b) {
      $(where + '-logo').hidden = !b.logo; if (b.logo) $(where + '-logo').src = b.logo
      $(where + '-bname').textContent = b.logo ? '' : b.name
      if (b.logo && b.name) $(where + '-logo').alt = b.name
    }
    if (bgWait) { bgWait = false; setBg(b && b.bgs && b.bgs.length ? pick(b.bgs) : siteBg()) }
  }
  function loadSiteBgs() {
    return fetch(URL_ + '/rest/v1/roar_transfer_backgrounds?select=id,url,sort,off&order=sort.asc,created_at.asc', { headers: { apikey: KEY } })
      .then(function (r) { return r.ok ? r.json() : [] }).catch(function () { return [] })
      .then(function (l) {
        siteBgs = Array.isArray(l) ? l : []
        try { localStorage.setItem('rt-bgs', JSON.stringify(siteBgs)) } catch (e) {}
        if (!bgWait && !bgSet) setBg(siteBg()); paintAdmBg()
      })
  }
  // the remembered list shows its picture at once; never a blank page: after a second and a half the site's own pick
  // a Pro who wears their own brand on their RoarTransfer: last time's look, logo and one of their pictures from the first frame
  try {
    var own0 = hope ? JSON.parse(localStorage.getItem('rt-own') || 'null') : null
    if (own0 && own0.style && own0.style.self) {
      wearLook(own0.style); ownKept = true
      if (own0.logo) { $('own-logo').src = own0.logo; $('own-logo').hidden = false }
      if (Array.isArray(own0.bgs) && own0.bgs.length) {
        var ob = ''; try { ob = localStorage.getItem('rt-own-bg') || '' } catch (e) {}
        // as the site's own pictures: the same one only when coming from another page of the site; a new visit or a reload picks another, never the one shown last (Alex, 2 Dec: "it keeps the same background when I refresh")
        if (!fromSite || own0.bgs.indexOf(ob) < 0) { var rest = own0.bgs.filter(function (u) { return u !== ob }); ob = pick(rest.length ? rest : own0.bgs); try { localStorage.setItem('rt-own-bg', ob) } catch (e) {} }
        wearOwn.bg = true; setBg(ob)
      }
    }
  } catch (e) {}
  if (!bgWait && !bgSet && onBgs().length) setBg(siteBg())
  setTimeout(function () { if (!bgSet) { bgWait = false; setBg(siteBg()) } }, 1500)

  // Admin > Backgrounds
  var bgBusy = false, bgSlim = false
  // pictures put in before they were made light (heavier than 1.5 MB): made light once, in place, when Admin opens
  async function slimBgs() {
    if (bgSlim || !isAdmin || !siteBgs) return
    bgSlim = true
    var heavy = 0
    for (var i = 0; i < siteBgs.length; i++) {
      var row = siteBgs[i], m = row.url.match(/\/roartransfer-brand\/(site\/[^?]+)$/)
      // only the ones that never went through shrink (made light ones are WebP or a small JPEG)
      if (!m || /\.webp$/i.test(m[1])) continue
      try {
        var h = await fetch(row.url, { method: 'HEAD' })
        if (Number(h.headers.get('content-length')) <= 1.5 * 1024 * 1024) continue
        var blob = await (await fetch(row.url)).blob()
        var u = await upPic(new File([blob], m[1].split('/').pop(), { type: blob.type }), 'site')
        var r = await sb.from('roar_transfer_backgrounds').update({ url: u }).eq('id', row.id)
        if (r.error) throw new Error(r.error.message)
        await sb.storage.from(BRAND_BUCKET).remove([m[1]])
        heavy++
      } catch (x) {}
    }
    if (heavy) loadSiteBgs()
  }
  function paintAdmBg() {
    if (!$('adm-bgs') || !isAdmin) return
    $('adm-bg-sub').textContent = pw('bgSub')
    var l = siteBgs || []
    $('adm-bg-n').textContent = $('tc-bg').textContent = fmtN(l.length)
    $('adm-bgs').innerHTML = l.map(function (b) { return '<div class="tile' + (b.off ? ' off' : '') + '"><img src="' + esc(b.url) + '" alt="" loading="lazy"><button type="button" class="x vis" data-bgoff="' + esc(b.id) + '" aria-pressed="' + (b.off ? 'true' : 'false') + '" aria-label="' + (b.off ? pw('bgOn') : pw('bgOff')) + '" title="' + (b.off ? pw('bgOn') : pw('bgOff')) + '"><svg><use href="#i-' + (b.off ? 'eyeoff' : 'eye') + '"/></svg></button><button type="button" class="x" data-bgrm="' + esc(b.id) + '" aria-label="Remove"><svg><use href="#i-x"/></svg></button></div>' }).join('')
      + '<button type="button" class="add" id="adm-bg-add"' + (bgBusy ? ' disabled' : '') + '><svg><use href="#i-up"/></svg>' + pw('bAdd') + '</button>'
    slimBgs()
  }
  $('adm-bgs').addEventListener('click', async function (e) {
    if (e.target.closest('#adm-bg-add')) { $('adm-bg-file').click(); return }
    var o = e.target.closest('[data-bgoff]')
    if (o) {
      var ob = (siteBgs || []).filter(function (y) { return y.id === o.dataset.bgoff })[0]; if (!ob) return
      ob.off = !ob.off; paintAdmBg()
      var ro = await sb.from('roar_transfer_backgrounds').update({ off: ob.off }).eq('id', ob.id)
      if (ro.error) { ob.off = !ob.off; paintAdmBg(); $('adm-bg-err').textContent = ro.error.message; $('adm-bg-err').hidden = false; return }
      try { localStorage.setItem('rt-bgs', JSON.stringify(siteBgs)) } catch (x2) {}
      return
    }
    var x = e.target.closest('[data-bgrm]'); if (!x) return
    var b = (siteBgs || []).filter(function (y) { return y.id === x.dataset.bgrm })[0]
    if (!b || !await rtAsk(pw('bgAsk'))) return
    x.disabled = true
    var r = await sb.from('roar_transfer_backgrounds').delete().eq('id', b.id)
    if (r.error) { x.disabled = false; $('adm-bg-err').textContent = r.error.message; $('adm-bg-err').hidden = false; return }
    var m = b.url.match(/roartransfer-brand\/(site\/[^?]+)$/)
    if (m) sb.storage.from(BRAND_BUCKET).remove([m[1]]).catch(function () {})
    loadSiteBgs()
  })
  $('adm-bg-file').addEventListener('change', async function (e) {
    var fl = [].slice.call(e.target.files || []); e.target.value = ''
    if (!fl.length) return
    $('adm-bg-err').hidden = true; bgBusy = true; paintAdmBg()
    var top = (siteBgs || []).reduce(function (a, b) { return Math.max(a, b.sort || 0) }, 0)
    for (var i = 0; i < fl.length; i++) {
      try {
        var u = await upPic(fl[i], 'site')
        var r = await sb.from('roar_transfer_backgrounds').insert({ url: u, sort: top + i + 1 })
        if (r.error) throw new Error(r.error.message)
      } catch (x) { $('adm-bg-err').textContent = x.message; $('adm-bg-err').hidden = false }
    }
    bgBusy = false; loadSiteBgs()
  })


  // ---- Admin > Website (Alex, 25 Oct): roartransfer.com's own visitor numbers, roar_site_stats ----
  var web = { tab: 'tx', days: '0', s: null, err: '' }
  // panes (Alex, 26 Oct): a row of tabs over parts of one page; the shown part fades up and away (0.2 s), the title
  // fades over, the chosen one rises in part by part. Used by Admin and by a Pro's My Pro transfers.
  function panes(segId, map, state, after, titled) {
    var t = 0
    segs(segId, function (f) {
      var b = $(segId).querySelector('[data-f="' + f + '"]')
      if (b && $(segId).scrollWidth > $(segId).clientWidth) b.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
      if (f === state.tab) return
      var out = $(map[state.tab])
      if (out) out.classList.add('leaving')
      if (titled) titled.forEach(function (id) { $(id).classList.add('leaving') })
      clearTimeout(t)
      t = setTimeout(function () {
        if (out) out.classList.remove('leaving')
        state.tab = f; showPane(map, state.tab); after(f)
        if (titled) titled.forEach(function (id) { var e = $(id); e.classList.remove('leaving', 'rp'); void e.offsetWidth; e.classList.add('rp') })
      }, 190)
    })
  }
  function showPane(map, tab) { for (var k in map) { var e = $(map[k]); if (e) e.hidden = k !== tab } }
  var ADM = { ov: 'pane-ov', all: 'pane-all', acc: 'pane-acc', pro: 'pane-pro', bg: 'pane-bg', web: 'adm-web', design: 'pane-design', studio: 'pane-studio' }
  var AT = { studio: ['ad.title', 'ad.sub'], ov: ['ad.title', 'ad.sub'], all: ['h.all', 's.all'], acc: ['h.acc', 's.acc'], pro: ['h.pro', 's.pro'], bg: ['h.bg', 's.bg'], web: ['webH', 'webSub'], design: ['dsH', 'dsSub'] }
  web.tab = 'ov'
  // one Admin for RoarTransfer and Studio (Alex, 3 Dec): Studio is a tab of it, which opens Studio's admin page
  panes('adm-tab', ADM, web, function (f) { paintWebTab(); if (f === 'web') loadWeb(); if (f === 'design') paintDesign(); if (f === 'studio') paintStuAdm() }, ['adm-h1', 'adm-sub'])
  // Admin > Studio, in this page (Alex, 5 Dec: "when I go to Studio something happens"): Studio's numbers from the roarstudio function
  var stuAdm = null
  function stuApi(action, body) {
    return sb.auth.getSession().then(function (r) {
      var t = r.data.session && r.data.session.access_token
      return fetch(URL_ + '/functions/v1/roarstudio', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ action: action }, body || {})) })
    }).then(function (x) { return x.json().catch(function () { return {} }).then(function (d) { if (!x.ok && !d.error) d.error = 'Error ' + x.status; return d }) })
  }
  function agoS(iso) { var m = (Date.now() - new Date(iso)) / 6e4; return m < 60 ? Math.max(1, Math.round(m)) + ' min' : m < 1440 ? Math.round(m / 60) + ' h' : Math.round(m / 1440) + ' d' }
  function paintStuAdm(again) {
    var box = $('pane-studio'); if (!box) return
    if (!stuAdm || again) { if (!stuAdm) box.innerHTML = '<ul class="files">' + loading + '</ul>'; stuApi('admin-stats').then(function (d) { stuAdm = d; drawStuAdm(); stuPro(); stuWait() }) }
    else { drawStuAdm(); stuPro(); stuWait() }
  }
  function drawStuAdm() {
    var box = $('pane-studio'), d = stuAdm; if (!box || !d) return
    if (d.error) { box.innerHTML = '<p class="err">' + esc(d.error) + '</p>'; return }
    var t = d.totals || {}, days = d.days || [], kt = d.kinds || {}, la = d.link_activity || {}
    var top = Math.max(1, days.reduce(function (a, x) { return Math.max(a, x.uploads + x.notes) }, 0))
    var kinds = ['video', 'image', 'audio'].filter(function (k) { return kt[k] }).map(function (k) { return { kind: k, n: kt[k].files, bytes: kt[k].bytes } }), kb = sum(kinds, 'bytes')
    box.innerHTML = '<div class="bar2"><span class="muted" style="font-size:13px">' + new Date().toLocaleString(loc(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '</span><button type="button" class="pill sm" id="sa-re">Refresh</button></div>'
      + '<div class="facts f4">' + tile('i-user', fmtN(t.accounts), 'Accounts · ' + fmtN(t.active7) + ' this week') + tile('i-box', fmtN(t.projects), 'Projects · ' + fmtN(t.folders) + ' folders · ' + fmtN(t.playlists) + ' playlists')
      + tile('i-file', fmtN(t.files), 'Files · ' + fmtN(t.finals) + ' final · ' + fmtN(t.approved) + ' approved') + tile('i-box', sz(t.storage), 'Stored')
      + tile('i-send', fmtN(t.notes), 'Notes · ' + fmtN(t.guest_notes) + ' from guests') + tile('i-link', fmtN(t.links), 'Links · ' + fmtN(t.finals_links) + ' Finals')
      + tile('i-eye', fmtN(la.view), 'Links opened') + tile('i-play', fmtN(la.stream), 'Links played') + '</div>'
      + '<h2>Last 30 days <span class="cnt">uploads and notes</span></h2><div class="chart"><div class="cols" style="grid-template-columns:repeat(' + Math.max(1, days.length) + ',minmax(0,1fr))">' + days.map(function (x) {
        var v = x.uploads + x.notes
        return '<i' + (v ? '' : ' class="z"') + ' style="height:' + (v ? Math.max(4, v / top * 100) : 2) + '%" title="' + esc(dayD(x.day) + ': ' + x.uploads + ' uploads, ' + x.notes + ' notes') + '"></i>'
      }).join('') + '</div>' + (days.length ? '<div class="ax"><span>' + dayD(days[0].day) + '</span><span>' + dayD(days[days.length - 1].day) + '</span></div>' : '') + '</div>'
      + '<h2>What they upload</h2><div class="kinds">' + (kinds.length ? '<div class="bar">' + kinds.map(function (k) { return '<i style="width:' + (kb ? k.bytes / kb * 100 : 100 / kinds.length) + '%;background:' + KC[k.kind] + '"></i>' }).join('') + '</div><div class="lg">' + kinds.map(function (k) { return '<span style="--c:' + KC[k.kind] + '">' + w('k_' + k.kind) + ' <b>' + fmtN(k.n) + '</b> · ' + sz(k.bytes) + '</span>' }).join('') + '</div>' : '<p class="empty">' + w('noneAll') + '</p>') + '</div>'
      + '<h2>Accounts <span class="cnt">' + fmtN((d.accounts || []).length) + '</span></h2><ul class="files top-list">' + ((d.accounts || []).map(function (a) {
        var u = { display_name: a.name, email: a.email }
        return '<li>' + av(u) + '<span class="ft"><b>' + esc(a.name || String(a.email || '').split('@')[0]) + '</b><small>' + esc(a.email || '') + '</small><span class="chips"><i class="dl">' + sz(a.storage) + '</i><i>' + fmtN(a.projects) + ' projects' + (a.member_of ? ' +' + a.member_of + ' shared' : '') + '</i><i>' + fmtN(a.uploads) + ' uploads</i><i>' + fmtN(a.notes) + ' notes</i><i>' + (a.last ? agoS(a.last) : '—') + '</i></span></span></li>'
      }).join('') || note(w('noneAll'))) + '</ul>'
      + '<h2>Biggest projects</h2><ul class="files top-list">' + ((d.top || []).map(function (q, n) { return '<li><span class="rank">' + (n + 1) + '</span><span class="ft"><b>' + esc(q.title) + '</b><small>' + esc(q.owner) + ' · ' + fmtN(q.files) + ' files · ' + agoS(q.updated) + '</small><span class="chips"><i class="dl">' + sz(q.bytes) + '</i></span></span></li>' }).join('') || note(w('noneAll'))) + '</ul>'
      + '<div id="sa-pro"></div><div id="sa-wl"></div>'
    $('sa-re').onclick = function () { paintStuAdm(true) }
  }
  function stuPro() {
    var box = $('sa-pro'); if (!box) return
    var months = 1, day = function (iso) { return new Date(iso).toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: 'numeric' }) }
    stuApi('pro-list').then(function (d) {
      if (!$('sa-pro')) return
      if (d.error) { box.innerHTML = '<h2>Studio Pro</h2><p class="empty">' + esc(d.error) + '</p>'; return }
      var ppl = d.people || []
      box.innerHTML = '<h2>Studio Pro <span class="cnt">' + ppl.filter(function (q) { return q.pro && !q.admin }).length + ' given</span></h2>'
        + '<p class="hint">Given from here, Pro covers RoarTransfer and Studio to the same date (a longer Pro they already have stays).</p>'
        + '<div class="bar2"><input class="in" id="sa-em" type="email" placeholder="Their Roar account email" autocomplete="off" style="flex:1;min-width:180px"><div class="seg" id="sa-m"><button type="button" data-m="1" class="on">1 month</button><button type="button" data-m="12">1 year</button><button type="button" data-m="0">Always</button></div><button type="button" class="pill main sm" id="sa-go">Make Pro</button></div>'
        + '<ul class="files top-list">' + (ppl.map(function (q) {
          var st = q.admin ? 'Admin · always' : q.pro ? (q.until ? 'Pro until ' + day(q.until) : 'Pro · always') : 'Ended' + (q.until ? ' ' + day(q.until) : '')
          var act = q.admin ? '' : q.pro ? '<button type="button" class="pill sm" data-sarv="' + esc(q.id) + '">Take away</button>' : '<button type="button" class="pill sm" data-saag="' + esc(q.email) + '">Give again</button>'
          return '<li>' + av({ display_name: q.name, email: q.email }) + '<span class="ft"><b>' + esc(q.name || String(q.email).split('@')[0]) + '</b><small>' + esc(q.email) + '</small><span class="chips"><i' + (q.pro || q.admin ? ' class="dl"' : '') + '>' + st + '</i></span></span>' + act + '</li>'
        }).join('') || note('Nobody yet.')) + '</ul>'
      $('sa-m').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; months = +b.dataset.m; box.querySelectorAll('#sa-m button').forEach(function (x) { x.classList.toggle('on', x === b) }) }
      var grant = function (email) {
        email = String(email || '').trim(); if (!email) { $('sa-em').focus(); return }
        $('sa-go').disabled = true
        stuApi('pro-grant', { email: email, months: months }).then(function (r) { if (r.error) { $('sa-go').disabled = false; window.alert(r.error); return } stuPro() })
      }
      $('sa-go').onclick = function () { grant($('sa-em').value) }
      $('sa-em').onkeydown = function (e) { if (e.key === 'Enter') grant(this.value) }
      box.querySelectorAll('[data-saag]').forEach(function (b) { b.onclick = function () { grant(b.dataset.saag) } })
      box.querySelectorAll('[data-sarv]').forEach(function (b) { b.onclick = async function () { if (!await rtAsk('Take Pro away now?')) return; stuApi('pro-revoke', { id: b.dataset.sarv }).then(function (r) { if (r.error) window.alert(r.error); else stuPro() }) } })
    })
  }
  function stuWait() {
    var box = $('sa-wl'); if (!box) return
    stuApi('waitlist-list').then(function (d) {
      if (!$('sa-wl')) return
      if (d.error) { box.innerHTML = '<h2>Waiting list</h2><p class="empty">' + esc(d.error) + '</p>'; return }
      var rows = d.rows || [], name = { 'studio-pro': 'Studio Pro', 'transfer-pro': 'RoarTransfer Pro' }
      box.innerHTML = '<h2>Waiting list <span class="cnt">' + rows.length + '</span>' + (rows.length ? ' <button type="button" class="pill sm" id="sa-cp">Copy emails</button>' : '') + '</h2>'
        + '<ul class="files top-list">' + (rows.map(function (q) { return '<li><span class="ft"><b>' + esc(q.email) + '</b><small>' + esc(name[q.plan] || q.plan) + (q.billing ? ' · ' + (q.billing === 'year' ? 'yearly' : 'monthly') : '') + (q.lang === 'el' ? ' · Greek' : '') + ' · ' + agoS(q.created_at) + '</small></span></li>' }).join('') || note('Nobody yet.')) + '</ul>'
      var cp = $('sa-cp'); if (cp) cp.onclick = function () { var t = rows.map(function (q) { return q.email }).filter(function (x, i, a) { return a.indexOf(x) === i }).join(', '); if (navigator.clipboard) copyNow(t); cp.textContent = 'Copied' }
    })
  }
  // Admin > Design (Alex, 3 Dec): sliders for the frames and the letters, the menu's words, a sample; live on this page, Save for everyone
  var dsSaved = null, dsNow = null
  var DS_EL = { 'Big windows: corners': 'Μεγάλα παράθυρα: γωνίες', 'Boxes and rows: corners': 'Κουτιά και γραμμές: γωνίες', 'Buttons and menus: roundness': 'Κουμπιά και μενού: στρογγύλεμα', 'Edge line': 'Περίγραμμα', 'Shadow': 'Σκιά', 'Window blur': 'Θόλωμα παραθύρων', 'Box glass': 'Γυαλί κουτιών', 'Window darkness': 'Σκούρο παραθύρων', 'Title size': 'Μέγεθος τίτλων', 'Menu text size': 'Γράμματα μενού', 'Main colour': 'Κύριο χρώμα', 'Menu: Send': 'Μενού: Send', 'Menu: My Files': 'Μενού: My Files', 'Menu: Studio': 'Μενού: Studio', 'Menu: Settings': 'Μενού: Settings', 'Frames': 'Πλαίσια', 'Letters and colour': 'Γράμματα και χρώμα', 'The menu': 'Το μενού', 'Sample': 'Δείγμα', 'Save for everyone': 'Αποθήκευση για όλους', 'Undo changes': 'Αναίρεση αλλαγών', 'Back to the original': 'Επαναφορά στα αρχικά', 'Saved. Everyone sees it now.': 'Αποθηκεύτηκε. Το βλέπουν όλοι τώρα.', 'Not saved yet': 'Δεν έχει αποθηκευτεί ακόμα', 'The site’s own': 'Το αρχικό του site', 'Put back the site’s own look? Press Save afterwards to put it on for everyone.': 'Να γυρίσει η αρχική εμφάνιση του site; Μετά πάτα Αποθήκευση για να μπει για όλους.', 'A row like the ones in your lists': 'Μια γραμμή σαν αυτές στις λίστες σου', 'Button': 'Κουμπί', 'Main button': 'Κύριο κουμπί', 'Full': 'Πλήρες' }
  function dw(t) { return lang === 'el' && DS_EL[t] ? DS_EL[t] : t }
  function paintDesign() {
    var box = $('pane-design'); if (!box || !window.rtDesign) return
    var D = window.rtDesign
    if (!dsNow) { dsSaved = D.get(); dsNow = D.get() }
    var GROUPS = [['Frames', ['frameR', 'boxR', 'pillR', 'rim', 'shadow', 'blur', 'glass', 'tint']], ['Letters and colour', ['title', 'menu', 'accent']], ['The menu', ['l_send', 'l_mine', 'l_studio', 'l_settings']]]
    var F = {}; D.FIELDS.forEach(function (f) { F[f[0]] = f })
    var shown = function (f) { var v = dsNow[f[0]]; return v == null || v === '' ? f[6] : v }
    var valTxt = function (f) { var v = shown(f); if (f[0] === 'pillR' && v >= 30) return dw('Full'); return v + (f[7] || '') }
    var row = function (k) {
      var f = F[k], set = dsNow[k] != null && dsNow[k] !== '', ctl
      if (f[2] === 'range') ctl = '<input type="range" data-ds="' + k + '" min="' + f[3] + '" max="' + f[4] + '" step="' + f[5] + '" value="' + shown(f) + '">'
      else if (f[2] === 'color') ctl = '<input type="color" data-ds="' + k + '" value="' + esc(shown(f)) + '">'
      else ctl = '<input class="in" type="text" data-ds="' + k + '" maxlength="' + f[4] + '" value="' + esc(set ? dsNow[k] : '') + '" placeholder="' + esc(f[6]) + '">'
      return '<div class="ds-row' + (set ? ' set' : '') + '"><div class="ds-top"><b>' + esc(dw(f[1])) + '</b>' + (f[2] === 'text' ? '' : '<span class="ds-v" data-dv="' + k + '">' + esc(valTxt(f)) + '</span>') +
        '<button type="button" class="ds-x" data-dx="' + k + '" title="' + esc(dw('The site’s own')) + '" aria-label="' + esc(dw('The site’s own')) + '"' + (set ? '' : ' hidden') + '><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></button></div>' + ctl + '</div>'
    }
    var dirty = JSON.stringify(dsNow) !== JSON.stringify(dsSaved)
    box.innerHTML = '<div class="ds">' +
      '<section class="ds-sample"><h3>' + esc(dw('Sample')) + '</h3><div class="files"><li class="ds-li"><span class="ds-th"></span><span class="ds-tx"><b>' + esc(dw('A row like the ones in your lists')) + '</b><small>v1 · 3.4 MB</small></span></li></div>' +
      '<div class="ds-btns"><button type="button" class="pill">' + esc(dw('Button')) + '</button><button type="button" class="pill main">' + esc(dw('Main button')) + '</button></div></section>' +
      GROUPS.map(function (g) { return '<section class="ds-group"><h3>' + esc(dw(g[0])) + '</h3><div class="ds-grid">' + g[1].map(row).join('') + '</div></section>' }).join('') +
      '<div class="ds-acts"><span class="ds-note" id="ds-note">' + (dirty ? esc(dw('Not saved yet')) : '') + '</span><button type="button" class="pill sm" id="ds-reset">' + esc(dw('Back to the original')) + '</button><button type="button" class="pill sm" id="ds-undo"' + (dirty ? '' : ' disabled') + '>' + esc(dw('Undo changes')) + '</button><button type="button" class="pill sm main" id="ds-save"' + (dirty ? '' : ' disabled') + '>' + esc(dw('Save for everyone')) + '</button></div></div>'
    var mark = function () {
      var d = JSON.stringify(dsNow) !== JSON.stringify(dsSaved)
      $('ds-save').disabled = !d; $('ds-undo').disabled = !d; $('ds-note').textContent = d ? dw('Not saved yet') : ''
    }
    box.querySelectorAll('[data-ds]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var k = inp.dataset.ds, f = F[k]
        if (f[2] === 'range') dsNow[k] = Number(inp.value); else if (f[2] === 'color') dsNow[k] = inp.value; else { var t = inp.value.trim(); if (t) dsNow[k] = t; else delete dsNow[k] }
        var dv = box.querySelector('[data-dv="' + k + '"]'); if (dv) dv.textContent = valTxt(f)
        var x = box.querySelector('[data-dx="' + k + '"]'); if (x) x.hidden = dsNow[k] == null
        inp.closest('.ds-row').classList.toggle('set', dsNow[k] != null)
        D.preview(dsNow); mark()
      })
    })
    box.querySelectorAll('[data-dx]').forEach(function (b) { b.onclick = function () { delete dsNow[b.dataset.dx]; D.preview(dsNow); paintDesign() } })
    $('ds-undo').onclick = function () { dsNow = JSON.parse(JSON.stringify(dsSaved)); D.preview(dsNow); paintDesign() }
    $('ds-reset').onclick = async function () { if (!await rtAsk(dw('Put back the site’s own look? Press Save afterwards to put it on for everyone.'))) return; dsNow = {}; D.preview(dsNow); paintDesign() }
    $('ds-save').onclick = function () {
      var b = $('ds-save'); b.disabled = true
      D.save(sb, dsNow).then(function (v) { dsSaved = JSON.parse(JSON.stringify(v)); paintDesign(); $('ds-note').textContent = dw('Saved. Everyone sees it now.') })
        .catch(function (e) { b.disabled = false; $('ds-note').textContent = (e && e.message) || 'Could not save' })
    }
  }

  segs('web-seg', function (f) { web.days = f; web.s = null; paintWeb(); loadWeb() })
  segs('tx-seg', function (f) {
    adm.days = f; adm.stats = null; paintStats()
    sb.rpc('roar_admin_transfer_stats', { days: Number(f) }).then(function (r) { if (r.error) admErr(r.error.message); else { adm.stats = r.data; paintStats() } })
  })
  // each pane's own title and the line under it
  function paintWebTab() {
    var k = AT[web.tab] || AT.ov, D = lang === 'el' ? EL : EN
    $('adm-h1').innerHTML = D[k[0]] || EN[k[0]] || pw(k[0])
    $('adm-sub').textContent = D[k[1]] || EN[k[1]] || pw(k[1])
  }
  function loadWeb() {
    if (!isAdmin) return
    sb.rpc('roar_site_stats', { days: Number(web.days) }).then(function (r) {
      web.err = r.error ? (/roar_site_stats|function/i.test(r.error.message) ? pw('wNoSql') : r.error.message) : ''
      web.s = r.error ? null : r.data || {}; paintWeb()
      ;['web-facts', 'web-chart', 'web-co', 'web-ref', 'web-pg', 'web-dev', 'web-lang'].forEach(function (id, n) { var e = $(id); e.classList.remove('rp'); void e.offsetWidth; e.style.animationDelay = n * 40 + 'ms'; e.classList.add('rp') })
    })
  }
  function webRows(list, name, key) {
    list = list || []
    var top = Math.max.apply(null, list.map(function (x) { return Number(x[key || 'n']) }).concat([1]))
    return list.length ? list.map(function (x, n) {
      var v = Number(x[key || 'n'])
      return '<li class="web-row"><span class="rank">' + (n + 1) + '</span><span class="wb"><b>' + esc(name(x)) + '</b><s style="width:' + Math.max(3, v / top * 100) + '%"></s></span><em>' + fmtN(v) + '</em></li>'
    }).join('') : note(pw('wNone'))
  }
  function paintWeb() {
    $('web-err').hidden = !web.err; $('web-err').textContent = web.err
    var s = web.s
    if (!s) { $('web-facts').innerHTML = ''; $('web-chart').innerHTML = ''; ['web-co', 'web-ref', 'web-pg', 'web-dev', 'web-lang'].forEach(function (id) { $(id).innerHTML = web.err ? '' : loading }); return }
    var vis = Number(s.visitors || 0), views = Number(s.views || 0)
    $('web-facts').innerHTML = tile('i-user', fmtN(vis), pw('wVis') + ' · ' + pw('wPer')(vis ? (views / vis).toFixed(1) : '0'))
      + tile('i-file', fmtN(views), pw('wViews')) + tile('i-cal', fmtN(s.today_visitors), pw('wToday')(s.today_visitors, fmtN(s.today_views)))
      + tile('i-timer', fmtN(s.now), pw('wNow') + ' · ' + fmtN(s.returning) + ' ' + pw('wRet'))
    var days = s.days || [], max = Math.max.apply(null, days.map(function (d) { return Number(d.visitors) }).concat([1]))
    $('web-chart').innerHTML = '<div class="cols" style="grid-template-columns:repeat(' + Math.max(1, days.length) + ',minmax(0,1fr))">' + days.map(function (d) {
      var v = Number(d.visitors)
      return '<i' + (v ? '' : ' class="z"') + ' style="height:' + (v ? Math.max(4, v / max * 100) : 2) + '%" title="' + esc(dayD(String(d.day).slice(0, 10)) + ': ' + fmtN(v) + ' ' + pw('wVis') + ' · ' + fmtN(d.views) + ' ' + pw('wViews')) + '"></i>'
    }).join('') + '</div>' + (days.length ? '<div class="ax"><span>' + dayD(String(days[0].day).slice(0, 10)) + '</span><span>' + dayD(String(days[days.length - 1].day).slice(0, 10)) + '</span></div>' : '')
    $('web-co').innerHTML = webRows(s.countries, function (x) { return country(x.country) })
    $('web-ref').innerHTML = webRows(s.refs, function (x) { return x.ref })
    $('web-pg').innerHTML = webRows(s.pages, function (x) { return (pw('pages') || {})[x.page] || x.page }, 'vs')
    $('web-dev').innerHTML = webRows(s.devices, function (x) { return x.device })
    $('web-lang').innerHTML = webRows(s.langs, function (x) { return x.lang === 'el' ? 'Ελληνικά' : x.lang === 'en' ? 'English' : x.lang })
  }

  // this page's own visit, counted once per load (not for the admins' browsers)
  function siteHit() {
    // a page made ready ahead (prerender) is counted only once it is really opened
    if (document.prerendering) { document.addEventListener('prerenderingchange', siteHit, { once: true }); return }
    try {
      if (localStorage.getItem('rt-admin')) return
      // a new number at each opening, kept nowhere: an id stored for counting would need consent like a cookie (26 Dec 2026)
      sessionStorage.removeItem('rt-vid')
      var v = Math.random().toString(36).slice(2) + Date.now().toString(36)
      var q = new URLSearchParams(location.search), r = q.get('utm_source') || ''
      if (!r && document.referrer) { try { r = new URL(document.referrer).hostname.replace(/^www\./, '') } catch (e) {} }
      if (/(^|\.)roartransfer\.com$/.test(r)) r = ''
      fetch(URL_ + '/rest/v1/rpc/roar_site_hit', { method: 'POST', keepalive: true, headers: { apikey: KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ v: v, p: getting ? 'link' : dropping ? 'receive' : 'home', r: r, l: lang }) }).catch(function () {})
    } catch (e) {}
  }

  // ---- the download page (?t=…): name, size, a preview, the expiry, Download; opens and downloads are counted
  // for the sender's panel (keepalive: the click starts the file at once and an ordinary request would be dropped) ----
  var got = null, gotFiles = []
  function countHit(t, dl) {
    fetch(URL_ + '/rest/v1/rpc/roar_transfer_hit', { method: 'POST', keepalive: true, headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ t: t, dl: dl }) }).catch(function () {})
  }
  function fetchFile(f) {
    var a = document.createElement('a')
    a.href = dlUrl(f); a.setAttribute('download', f.name || ''); a.rel = 'noopener'
    document.body.appendChild(a); a.click(); a.remove()
    if (!f.counted) countHit(f.token, true)
  }
  // iPhone: no Save to Photos (Alex, 14 Nov: "download it normally, to Files, as everywhere else")
  var IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  // Safari on an iPhone opens a video in its player even when told to save it (Alex, 14 Nov: "it shows me a player"), so
  // there the file is asked for as plain bytes (roar-transfer-get &o=1), which Safari can only download, to Files
  function dlUrl(f) {
    if (!IOS) return f.url
    try {
      var u = new URL(f.url)
      if (/\/functions\/v1\/roar-transfer-get$/.test(u.pathname) && u.searchParams.get('dl') === '1') { u.searchParams.set('o', '1'); return u.href }
    } catch (e) {}
    return f.url
  }
  var getPw = '', autoDl = location.hash === '#dl'
  // a file kept only in pCloud (Alex, 22 Oct): pCloud's direct address works only for the browser that asks for it,
  // so the page asks pCloud's public API itself, without a Referer (pCloud refuses a foreign one), for the download
  // address and, for a video or a picture, one to show it
  async function pcResolve(d) {
    var one = async function (f) {
      if (!f || !f.pcloud) return
      var ask = async function (dl) {
        var r = await fetch('https://' + f.pcloud.host + '/getpublinkdownload?code=' + encodeURIComponent(f.pcloud.code) + (dl ? '&forcedownload=1' : ''), { referrerPolicy: 'no-referrer' })
        var j = await r.json()
        return j.result === 0 && j.hosts && j.hosts.length ? 'https://' + j.hosts[0] + j.path : ''
      }
      try {
        var u = await ask(true)
        if (u) f.url = u
        if (/^(video|image|audio)\//.test(f.type || '')) f.view = await ask(false)
      } catch (e) { /* the pCloud page itself stays as url */ }
    }
    if (d && !d.error) { await one(d); if (d.files) await Promise.all(d.files.map(one)) }
    return d
  }
  // while it waits for the payment: quietly ask again, and open the page as usual once it is unlocked
  var payTimer = 0
  async function payAgain() {
    var hd = {}
    try { var s0 = (await sb.auth.getSession()).data.session; if (s0) hd.Authorization = 'Bearer ' + s0.access_token } catch (e) {}
    fetch(URL_ + '/functions/v1/roar-transfer-get?t=' + encodeURIComponent(getToken), { headers: getPw ? Object.assign({ 'x-rt-password': getPw }, hd) : hd })
      .then(function (r) { return r.json() })
      .then(function (d) { if (d.error === 'payment') payTimer = setTimeout(payAgain, 30000); else load() })
      .catch(function () { payTimer = setTimeout(payAgain, 30000) })
  }
  async function load() {
    $('get-wait').hidden = false
    // signed in, the page says who asks: an ended link then gives its one last download
    var hd = {}
    try { var s0 = (await sb.auth.getSession()).data.session; if (s0) hd.Authorization = 'Bearer ' + s0.access_token } catch (e) {}
    fetch(URL_ + '/functions/v1/roar-transfer-get?t=' + encodeURIComponent(getToken), { headers: getPw ? Object.assign({ 'x-rt-password': getPw }, hd) : hd })
      .then(function (r) { return r.json() })
      .then(pcResolve)
      .then(function (d) {
        got = d
        // an admin's look is never counted as an open (the sender would see it in Details; security check, 15 Nov)
        var adm = d.admin || (d.files || []).some(function (f) { return f.admin })
        if (!d.error && !adm) countHit(getToken, false); paintGet()
        // Download in the email (roartransfer.com/<token>#dl, Alex 21 Oct): the download starts by itself, once
        if (!d.error && autoDl) { autoDl = false; try { history.replaceState(null, '', location.pathname + location.search) } catch (e) {} setTimeout(function () { $('get-go').click() }, 400) }
      })
      .catch(function () { got = { error: 'offline' }; paintGet() })
  }
  function paintGet() {
    if (got) useBrand(got.brand, 'get')
    if (!got) return
    $('get-wait').hidden = true
    // who sent it and the title; with a password, only those until the password is right
    $('get-title').hidden = !got.title; $('get-title').textContent = got.title || ''
    $('get-msg').hidden = !got.message; $('get-msg').textContent = got.message || ''
    var locked = got.error === 'password'
    $('get-pwf').hidden = !locked
    if (locked) {
      ;['get-ic', 'get-h', 'get-n', 'get-list', 'get-exp', 'get-clock', 'get-go', 'get-vid', 'get-img', 'get-aud'].forEach(function (id) { $(id).hidden = true })
      $('get-sub').hidden = !got.from; subSet(got.from ? w('gFrom')(got.from) : '')
      $('get-pwh').textContent = w('gLocked'); $('get-pw').placeholder = w('gPw'); $('get-pwgo').querySelector('span').textContent = w('gOpen')
      $('get-pwe').hidden = !got.wrong && !got.slow; $('get-pwe').textContent = got.slow ? w('gSlow') : w('gWrong')
      return
    }
    // awaiting payment (Alex, 10 Nov 2026): a kind word, who sent it, the title and the files greyed, nothing to press;
    // roar-transfer-get gives no address while it is locked. The page asks again every 30 s, so it opens by itself.
    var pay = got.error === 'payment'
    $('get-pay').hidden = !pay
    $('get-list').classList.toggle('paylock', pay)
    clearTimeout(payTimer)
    if (pay) {
      ;['get-ic', 'get-h', 'get-n', 'get-grace', 'get-last', 'get-exp', 'get-clock', 'get-go', 'get-vid', 'get-img', 'get-aud'].forEach(function (id) { $(id).hidden = true })
      var pf = got.files || []
      $('get-sub').hidden = !got.from
      subSet(got.from ? w('gFrom')(got.from) + (pf.length > 1 ? ' ' + pf.length + ' ' + w('files') + ' · ' + size(pf.reduce(function (n, f) { return n + Number(f.size || 0) }, 0)) : '') : '')
      $('get-list').hidden = !pf.length
      $('get-list').innerHTML = pf.map(function (f) {
        return '<li><span class="fi"><svg><use href="#' + icon(f.type || '') + '"/></svg></span><span class="ft"><b>' + esc(f.name || 'file') + '</b><small>' + size(f.size) + '</small></span><span class="lk" aria-hidden="true"><svg><use href="#i-lock"/></svg></span></li>'
      }).join('')
      payTimer = setTimeout(payAgain, 30000)
      return
    }
    var bad = !!got.error
    var offer = bad && got.grace && !user
    $('get-ic').hidden = !bad || offer; $('get-h').hidden = !bad || offer; $('get-n').hidden = !bad
    $('get-grace').hidden = !offer
    $('get-last').hidden = bad || !got.last
    $('get-sub').hidden = bad
    ;['get-list', 'get-go'].forEach(function (id) { $(id).hidden = bad }); $('get-exp').hidden = true; $('get-clock').hidden = bad
    if (bad) {
      var k = got.error === 'expired' ? 'gGone' : got.error === 'used' ? 'gUsed' : got.error === 'offline' ? 'gOff' : 'gBad'
      $('get-ic').innerHTML = '<svg><use href="#' + (k === 'gGone' ? 'i-timer' : 'i-x') + '"/></svg>'
      $('get-h').textContent = w(k); $('get-n').textContent = w(k + 'N')
      if (got.grace && !user) $('get-n').hidden = true
      $('get-vid').hidden = true; $('get-img').hidden = true; audStop()
      return
    }
    // a folder's link (Alex, 6 Dec: "a folder like mine in My Files, only that one folder"): its own page
    $('v-get').classList.toggle('gf-on', !!got.folder); $('get-fold').hidden = !got.folder
    if (got.folder) { paintFolder(); return }
    if ($('get-go').parentNode !== $('v-get')) $('v-get').insertBefore($('get-go'), $('get-back'))
    // one file (an older link) or the whole upload (one link for many)
    gotFiles = got.files || [{ token: getToken, name: got.name, size: got.size, type: got.type, url: got.url, view: got.view, counted: got.counted, used: got.used, left: got.left }]
    // every file downloaded as many times as it may be (Alex, 23 Oct): shown like an ended link
    if (gotFiles.every(function (f) { return f.used })) { got = { error: 'used', title: got.title, message: got.message }; paintGet(); return }
    var one = gotFiles.length === 1 ? gotFiles[0] : null
    var vid = one && /^video\//.test(one.type || ''), img = one && /^image\//.test(one.type || '')
    if (vid && one.view && !$('get-vid').src) $('get-vid').src = one.view
    if (img && one.view && !$('get-img').src) $('get-img').src = one.view
    $('get-vid').hidden = !(vid && one.view); $('get-img').hidden = !(img && one.view)
    // a sound: its player with the waveform; with many files, the first sound waits in it and each sound has a play
    var firstAud = gotFiles.filter(function (f) { return isAud(f) && f.view && !f.used })[0]
    if (firstAud && !gotFiles.some(isCur)) audLoad(firstAud, false)
    if (!firstAud) audStop()
    subSet(got.from
      ? w('gFrom')(got.from) + (gotFiles.length > 1 ? ' ' + gotFiles.length + ' ' + w('files') + ' · ' + size(gotFiles.reduce(function (n, f) { return n + Number(f.size || 0) }, 0)) : '')
      : gotFiles.length > 1 ? w('gSubMany')(gotFiles.length, size(gotFiles.reduce(function (n, f) { return n + Number(f.size || 0) }, 0))) : w('gSubOne'))
    $('get-list').classList.toggle('one', gotFiles.length === 1)   // one file: its name and size as one plain line (version I)
    $('get-list').innerHTML = gotFiles.map(function (f, n) {
      return '<li' + (f.used ? ' class="used"' : '') + '><span class="fi"><svg><use href="#' + icon(f.type || '') + '"/></svg></span><span class="ft"><b>' + esc(f.name || 'file') + '</b><small>' + size(f.size) + (f.used ? ' · ' + w('gUsed') : f.left != null ? ' · ' + w('gLeft')(Number(f.left) || 0) : '') + '</small></span>'
        + (gotFiles.length > 1 && isAud(f) && f.view && !f.used ? '<button type="button" class="getpl' + (isCur(f) ? ' on' : '') + '" data-n="' + n + '" aria-label="Play"><svg viewBox="0 0 24 24"><path d="' + (isCur(f) && !$('aud-el').paused ? AUD_PAUSE : AUD_PLAY) + '" fill="currentColor"/></svg></button>' : '')
        + (gotFiles.length > 1 && !f.used ? '<a class="getdl" href="' + esc(dlUrl(f)) + '" download="' + esc(f.name || '') + '" data-n="' + n + '" title="' + esc(w('gOne')) + '" aria-label="' + esc(w('gOne')) + '"><svg><use href="#i-down"/></svg></a>' : '') + '</li>'
    }).join('')
    // the last download says nothing about how long it stays (Alex, 26 Oct: kept 5 days, not shown)
    // how long is left (Alex, 6 Dec, version I): "3 days left", the day and hour, a bar that empties toward the end;
    // the whole is the plan's days that hold what is left (1, 3, 7, 30, 90), since the link does not say when it began
    var ms = new Date(got.expires).getTime()
    $('get-exp').hidden = true
    $('get-exp').querySelector('span').textContent = w('gExpires') + ' ' + day(ms) + ' ' + hour(ms)
    $('get-clock').hidden = !!got.last || !isFinite(ms)
    if (isFinite(ms)) {
      var leftMs = Math.max(0, ms - Date.now()), H = 3600e3, D = 24 * H, el2 = lang === 'el'
      var dd = Math.floor(leftMs / D), hh = Math.floor(leftMs / H)
      $('gc-left').textContent = leftMs <= 0 ? (el2 ? 'Έληξε' : 'Ended') : dd >= 1 ? (el2 ? (dd === 1 ? '1 μέρα ακόμα' : dd + ' μέρες ακόμα') : (dd === 1 ? '1 day left' : dd + ' days left')) : hh >= 1 ? (el2 ? hh + (hh === 1 ? ' ώρα ακόμα' : ' ώρες ακόμα') : hh + (hh === 1 ? ' hour left' : ' hours left')) : (el2 ? 'Λίγα λεπτά ακόμα' : 'Minutes left')
      $('gc-at').textContent = day(ms) + ' · ' + hour(ms)
      var whole = [1, 3, 7, 30, 90, 365].map(function (d) { return d * D }).filter(function (t) { return t >= leftMs })[0] || leftMs || 1
      $('gc-fill').style.width = Math.max(2, Math.min(100, leftMs / whole * 100)).toFixed(1) + '%'
      $('get-clock').classList.toggle('soon', leftMs < D)
    }
    $('get-go').querySelector('span').textContent = gotFiles.length > 1 ? w('gAll') : w('gGo')
    $('get-go').href = one ? dlUrl(one) : '#'
    if (one) $('get-go').setAttribute('download', one.name || ''); else $('get-go').removeAttribute('download')
    if (zipping) zipLabel(w('zGo')); else zipSoon()
  }
  // ---- a folder's link (Alex, 6 Dec): the folder's name, how many and how big, then its files as tiles like My Files
  // (the picture, the name and size under it, a round download on the picture); ended files stay, greyed. A tap on a
  // picture or a video opens it big; Download all makes one .zip of what is alive. ----
  var gfEnded = []
  function gfPic(f) {
    var vid = /^video\//.test(f.type || ''), img = /^image\//.test(f.type || '')
    if (f.view && img) return '<img src="' + esc(f.view) + '" alt="" loading="lazy">'
    if (f.view && vid) return '<video src="' + esc(f.view) + '#t=0.5" muted playsinline preload="metadata"></video><span class="gf-play"><svg><use href="#i-play"/></svg></span>'
    return '<span class="gf-ic"><svg><use href="#' + icon(f.type || '') + '"/></svg></span>'
  }
  // like My Files (Alex, 6 Dec, sample "Folder link sample"): search, kinds (videos, photos, other files), grid or list,
  // the tiles' size on a computer, Download all small at the foot's right (sticky on a phone)
  var GF_I = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    v: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9.5 5 2.5-5 2.5z" fill="currentColor"/></svg>',
    i: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="9.5" r="1.6"/><path d="m4 18 5.5-5.5 4 4 2.5-2.5L20 18"/></svg>',
    d: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M14 3v5h5"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg>'
  }
  var gfs = { q: '', k: '', mode: 'grid', tw: 210 }
  try { var gfk = JSON.parse(localStorage.getItem('rt-gfview') || 'null'); if (gfk) { if (gfk.mode === 'list') gfs.mode = 'list'; if (gfk.tw >= 150 && gfk.tw <= 340) gfs.tw = gfk.tw } } catch (e) {}
  function gfKind(f) { var t = f.type || ''; return /^video\//.test(t) ? 'v' : /^image\//.test(t) ? 'i' : 'd' }
  function gfKeep() { try { localStorage.setItem('rt-gfview', JSON.stringify({ mode: gfs.mode, tw: gfs.tw })) } catch (e) {} }
  function gfBody() {
    var box = $('gf-body'); if (!box) return
    var q = gfs.q.trim().toLowerCase()
    var fit = function (f) { return (!gfs.k || gfKind(f) === gfs.k) && (!q || String(f.name || '').toLowerCase().indexOf(q) >= 0) }
    var liveR = [], off = []
    gotFiles.forEach(function (f, i) { if (fit(f)) liveR.push([f, i]) })
    gfEnded.forEach(function (f) { if (fit(f)) off.push([f, -1]) })
    var rows = liveR.concat(off)
    var dl = function (f, i) { return '<a class="gf-dl" href="' + esc(dlUrl(f)) + '" download="' + esc(f.name || '') + '" data-n="' + i + '" title="' + esc(w('gOne')) + '" aria-label="' + esc(w('gOne')) + '"><svg><use href="#i-down"/></svg></a>' }
    var pic = function (f, i, isOff, withDl) {
      var media = f.view && /^(video|image)\//.test(f.type || '')
      return '<div class="gf-pic' + (media && !isOff ? ' open' : '') + '"' + (isOff ? '' : ' data-n="' + i + '"') + '>' + gfPic(f)
        + (isOff ? '<i class="gf-x">' + esc(f.used ? w('gUsed') : w('expired')) + '</i>' : withDl ? dl(f, i) : '') + '</div>'
    }
    if (!(gotFiles.length + gfEnded.length)) { box.innerHTML = ''; return }
    if (!rows.length) { box.innerHTML = '<p class="gf-none">' + esc(lang === 'el' ? 'Τίποτα με αυτό το όνομα.' : 'Nothing by that name.') + '</p>'; return }
    box.innerHTML = gfs.mode === 'list'
      ? '<div class="gf-list">' + rows.map(function (r) { var f = r[0], i = r[1], isOff = i < 0; return '<div class="gf-row' + (isOff ? ' off' : '') + '">' + pic(f, i, isOff, false) + '<b>' + esc(f.name || 'file') + '</b><small>' + size(f.size) + '</small>' + (isOff ? '<span></span>' : dl(f, i)) + '</div>' }).join('') + '</div>'
      : '<div class="gf-grid" style="--gf-tw:' + gfs.tw + 'px">' + rows.map(function (r) { var f = r[0], i = r[1], isOff = i < 0; return '<div class="gf-t' + (isOff ? ' off' : '') + '">' + pic(f, i, isOff, true) + '<b>' + esc(f.name || 'file') + '</b><small>' + size(f.size) + '</small></div>' }).join('') + '</div>'
  }
  function gfBar() {
    var bar = $('gf-bar'); if (!bar) return
    Array.prototype.forEach.call(bar.querySelectorAll('[data-gk]'), function (b) { b.classList.toggle('on', gfs.k === b.dataset.gk) })
    Array.prototype.forEach.call(bar.querySelectorAll('[data-gm]'), function (b) { b.classList.toggle('on', gfs.mode === b.dataset.gm) })
    var r = $('gf-rng'); if (r) r.hidden = gfs.mode !== 'grid'
  }
  function paintFolder() {
    var all = got.files || []
    gotFiles = all.filter(function (f) { return !f.ended && !f.used })
    gfEnded = all.filter(function (f) { return f.ended || f.used })
    ;['get-list', 'get-vid', 'get-img', 'get-exp', 'get-clock', 'get-last'].forEach(function (id) { $(id).hidden = true })
    audStop()
    // "sent you a folder" (Alex, 6 Dec)
    $('get-sub').hidden = !got.from; subSet(got.from ? w('gFrom')(got.from) + (lang === 'el' ? ' έναν φάκελο' : ' a folder') : '')
    $('get-title').hidden = false; $('get-title').textContent = got.title || 'Folder'
    var bytes = gotFiles.reduce(function (n, f) { return n + Number(f.size || 0) }, 0)
    var n = gotFiles.length, el = lang === 'el'
    var line = n ? n + ' ' + (el ? (n === 1 ? 'αρχείο' : 'αρχεία') : (n === 1 ? 'file' : 'files')) + ' · ' + size(bytes) : (el ? 'Ο φάκελος είναι άδειος.' : 'This folder is empty.')
    var kinds = ['v', 'i', 'd'].filter(function (k) { return all.some(function (f) { return gfKind(f) === k }) })
    if (gfs.k && kinds.indexOf(gfs.k) < 0) gfs.k = ''
    var kw = { v: el ? 'Βίντεο' : 'Videos', i: el ? 'Φωτογραφίες' : 'Photos', d: el ? 'Αρχεία' : 'Files' }
    var keepQ = document.activeElement && document.activeElement.id === 'gf-q'
    // no folder name or count at the top (Alex, 6 Dec: the count is at the foot); a soft line under the sender
    $('get-title').hidden = true
    $('get-fold').innerHTML = '<i class="gf-sep" aria-hidden="true"></i>'
      + (all.length > 1 ? '<div class="gf-bar" id="gf-bar"><label class="gf-q">' + GF_I.search + '<input type="search" id="gf-q" placeholder="' + esc(el ? 'Αναζήτηση στα αρχεία' : 'Search in these files') + '" value="' + esc(gfs.q) + '" autocomplete="off"></label>'
        + (kinds.length > 1 ? '<div class="gf-seg">' + kinds.map(function (k) { return '<button type="button" data-gk="' + k + '" title="' + esc(kw[k]) + '" aria-label="' + esc(kw[k]) + '">' + GF_I[k] + '</button>' }).join('') + '</div>' : '')
        + '<div class="gf-seg"><button type="button" data-gm="grid" title="Grid" aria-label="Grid">' + GF_I.grid + '</button><button type="button" data-gm="list" title="List" aria-label="List">' + GF_I.list + '</button></div></div>' : '')
      + '<div id="gf-body"></div>'
      + '<div class="gf-foot" id="gf-foot"' + (n ? '' : ' hidden') + '><span class="gf-fn">' + esc(line) + '</span><input type="range" class="gf-rng" id="gf-rng" min="150" max="340" step="2" value="' + gfs.tw + '" aria-label="Size"></div>'
    gfBody(); gfBar()
    // Download all lives in the foot here; paintGet puts it back for a plain link
    var go = $('get-go'); $('gf-foot').appendChild(go)
    go.hidden = !n
    go.querySelector('span').textContent = n > 1 ? (el ? 'Λήψη όλων' : 'Download all') : w('gGo')
    var one = n === 1 ? gotFiles[0] : null
    go.href = one ? dlUrl(one) : '#'
    if (one) go.setAttribute('download', one.name || ''); else go.removeAttribute('download')
    if (zipping) zipLabel(w('zGo')); else zipSoon()
    if (keepQ) { var qi = $('gf-q'); if (qi) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length) } }
  }
  function gfOpen(f) {
    var lb = document.createElement('div'); lb.className = 'gf-lb'
    lb.innerHTML = (/^video\//.test(f.type || '') ? '<video src="' + esc(f.view) + '" controls autoplay playsinline></video>' : '<img src="' + esc(f.view) + '" alt="">')
      + '<button type="button" class="gf-lbx" aria-label="Close"><svg><use href="#i-x"/></svg></button>'
    var close = function () { lb.classList.add('out'); setTimeout(function () { lb.remove() }, 220); document.removeEventListener('keydown', key) }
    var key = function (e) { if (e.key === 'Escape') close() }
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.closest('.gf-lbx')) close() })
    document.addEventListener('keydown', key)
    document.body.appendChild(lb)
  }
  // ---- a sound's player (Alex, 27 Nov), RoarStudio's way: the waveform drawn as bars from the sound itself (decoded in
  // the browser, up to a size a phone can hold; past that a thin line), the played part in red, a white line where it
  // is, tap or drag anywhere on it to go there. Listening is not counted as a download. ----
  var AUD_PLAY = 'M8 5.5v13l11-6.5z', AUD_PAUSE = 'M7 5h3.6v14H7zM13.4 5H17v14h-3.6z'
  var AUD_EXT = /\.(mp3|wav|wave|aif|aiff|aifc|flac|m4a|aac|ogg|oga|opus|caf|weba)$/i
  var audFile = null, audPeaks = null, audHover = -1, audDrag = false, audJob = 0
  function isCur(f) { return !!(audFile && f && (f.token || f.view) === (audFile.token || audFile.view)) }
  function isAud(f) { return /^audio\//.test(f.type || '') || AUD_EXT.test(f.name || '') }
  function audMmss(t) { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2) }
  function audStop() {
    var el = $('aud-el'); if (!el) return
    try { el.pause() } catch (e) {}
    if (el.getAttribute('src')) { el.src = ''; el.removeAttribute('src') }
    audFile = null; audPeaks = null; audJob++; $('get-aud').hidden = true
  }
  function audIcons() {
    var on = !$('aud-el').paused
    $('aud-ic').setAttribute('d', on ? AUD_PAUSE : AUD_PLAY)
    $('aud-pp').setAttribute('aria-label', on ? 'Pause' : 'Play')
    Array.prototype.forEach.call(document.querySelectorAll('#get-list .getpl'), function (b) { var me = isCur(gotFiles[+b.dataset.n]); b.classList.toggle('on', me); b.querySelector('path').setAttribute('d', me && on ? AUD_PAUSE : AUD_PLAY) })
  }
  function audLoad(f, play) {
    var el = $('aud-el')
    audFile = f; audPeaks = null
    $('get-aud').hidden = false
    $('aud-name').textContent = f.name || 'Sound'
    $('aud-cur').textContent = '0:00'; $('aud-dur').textContent = ''
    el.src = f.view
    if (play) { var p = el.play(); if (p && p.catch) p.catch(function () {}) }
    try { if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: f.name || 'Sound', artist: (got && got.from) || 'RoarTransfer' }) } catch (e) {}
    audIcons(); requestAnimationFrame(audDraw)
    // the waveform: the file itself, decoded here, when it is small enough (a long WAV would not fit a phone's memory)
    var job = ++audJob, cap = (IOS ? 40 : 120) * 1024 * 1024, AC = window.AudioContext || window.webkitAudioContext
    if (!AC || Number(f.size || 0) > cap) return
    // a big one is read only once they press play (28 Dec 2026): opening a link used to bring the whole file, played or not
    if (Number(f.size || 0) > 8 * 1024 * 1024 && el.paused) { el.addEventListener('play', function () { if (job === audJob) audShape(f, job, AC) }, { once: true }); return }
    audShape(f, job, AC)
  }
  function audShape(f, job, AC) {
    fetch(f.view, { mode: 'cors', credentials: 'omit' }).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer() }).then(function (buf) {
      if (job !== audJob) return
      var ctx = new AC()
      return new Promise(function (ok, no) { ctx.decodeAudioData(buf, ok, no) }).then(function (ab) {
        try { ctx.close() } catch (e) {}
        if (job !== audJob) return
        var BINS = 600, n = ab.length, per = n / BINS, out = new Array(BINS), chans = []
        for (var c = 0; c < ab.numberOfChannels; c++) chans.push(ab.getChannelData(c))
        for (var b = 0; b < BINS; b++) {
          var s0 = Math.floor(b * per), e0 = Math.max(s0 + 1, Math.floor((b + 1) * per)), step = Math.max(1, Math.floor((e0 - s0) / 1500)), m = 0
          for (var k = 0; k < chans.length; k++) { var ch = chans[k]; for (var i = s0; i < e0; i += step) { var v = ch[i] < 0 ? -ch[i] : ch[i]; if (v > m) m = v } }
          out[b] = Math.min(1, Math.pow(m, 0.8))
        }
        audPeaks = out; audDraw()
      }, function () { try { ctx.close() } catch (e) {} })
    }).catch(function () {})
  }
  function audToggle() { var el = $('aud-el'); if (el.paused) { var p = el.play(); if (p && p.catch) p.catch(function () {}) } else el.pause() }
  function audDraw() {
    var cv = $('aud-cv'); if (!cv || $('get-aud').hidden) return
    var r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1
    if (!r.width) return
    if (cv.width !== Math.round(r.width * d)) { cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d) }
    var g = cv.getContext('2d'), wd = cv.width, h = cv.height, el = $('aud-el'), dur = el.duration || 0
    var pos = dur && isFinite(dur) ? el.currentTime / dur * wd : 0
    g.clearRect(0, 0, wd, h)
    var bars = Math.floor(wd / (3 * d)), pk = audPeaks
    for (var i = 0; i < bars; i++) {
      var m = .05
      if (pk) { var a = Math.floor(i / bars * pk.length), b = Math.max(a + 1, Math.floor((i + 1) / bars * pk.length)); m = 0; for (var j = a; j < b; j++) m = Math.max(m, pk[j] || 0) }
      var bh = Math.max(2 * d, m * h * .9), bx = i * 3 * d
      g.fillStyle = bx < pos ? '#ff3b2f' : audHover >= 0 && bx < audHover ? 'rgba(255,255,255,.55)' : 'rgba(214,220,228,.36)'
      g.fillRect(bx, (h - bh) / 2, 2 * d, bh)
    }
    if (pos) { g.fillStyle = '#fff'; g.fillRect(pos - d, 0, 2 * d, h) }
  }
  if ($('aud-el')) {
    var audEl = $('aud-el'), audWave = $('aud-wave'), audRaf = 0
    var audTick = function () { audRaf = 0; $('aud-cur').textContent = audMmss(audEl.currentTime); audDraw(); if (!audEl.paused) audRaf = requestAnimationFrame(audTick) }
    var audSeek = function (x) { var r = audWave.getBoundingClientRect(); if (!audEl.duration || !isFinite(audEl.duration)) return; audEl.currentTime = Math.max(0, Math.min(1, (x - r.left) / r.width)) * audEl.duration; audTick() }
    audEl.addEventListener('loadedmetadata', function () { $('aud-dur').textContent = isFinite(audEl.duration) ? audMmss(audEl.duration) : ''; audDraw() })
    audEl.addEventListener('play', function () { audIcons(); if (!audRaf) audRaf = requestAnimationFrame(audTick) })
    audEl.addEventListener('pause', audIcons)
    audEl.addEventListener('ended', function () { audIcons(); audTick() })
    audEl.addEventListener('timeupdate', function () { if (audEl.paused) audTick() })
    $('aud-pp').addEventListener('click', audToggle)
    audWave.addEventListener('pointerdown', function (e) { audDrag = true; try { audWave.setPointerCapture(e.pointerId) } catch (er) {} audSeek(e.clientX) })
    audWave.addEventListener('pointermove', function (e) { var r = audWave.getBoundingClientRect(); if (e.pointerType === 'mouse') audHover = (e.clientX - r.left) * (window.devicePixelRatio || 1); if (audDrag) audSeek(e.clientX); else audDraw() })
    var audEnd = function () { audDrag = false }
    audWave.addEventListener('pointerup', audEnd); audWave.addEventListener('pointercancel', audEnd)
    audWave.addEventListener('pointerleave', function () { audHover = -1; audDraw() })
    window.addEventListener('resize', audDraw)
  }
  // ---- Download all as one .zip (Alex, 1 Nov 2026). zip.js writes it (stored, no compression, zip64 past 4 GB).
  // Where the browser can, zip-sw.js (scope /__zip/ only) streams it straight to the disk, any size, with the browser's
  // own progress; Safari, or no service worker: made in memory up to ZIP_MEM; past that, or when it fails, one by one.
  var ZIP_MEM = (IOS ? 1 : 2) * 1024 * 1024 * 1024
  var SAFARI = /Safari\//.test(navigator.userAgent) && !/Chrome\/|Chromium\/|CriOS\/|FxiOS\/|Edg\/|EdgiOS\/|Android/.test(navigator.userAgent)
  var zipping = false
  function zipName() {
    var t = String((got && got.title) || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80)
    return (t || 'RoarTransfer ' + getToken) + '.zip'
  }
  function zipLabel(txt) { $('get-go').querySelector('span').textContent = txt || w('gAll') }
  function oneByOne(list) {
    var i = 0
    ;(function next() { if (i >= list.length) return; fetchFile(list[i++]); setTimeout(next, 1200) })()
  }
  // a file read for the zip comes through roartransfer.com itself (cloudflare/worker.js /__dl/): R2 answers a page
  // only from its own site, and the link's address goes on to R2 by a redirect, after which the browser no longer says
  // which site asks ("Load failed" in Safari, 1 Nov). Not through here (pCloud, older files): their own address.
  function zipSrc(f) {
    try {
      var u = new URL(f.url)
      if (/\/functions\/v1\/roar-transfer-get$/.test(u.pathname) && u.searchParams.get('dl') === '1' && /^[A-Za-z0-9]{6,32}$/.test(u.searchParams.get('t') || ''))
        return location.origin + '/__dl/' + u.searchParams.get('t') + (u.searchParams.get('c') ? '?c=' + encodeURIComponent(u.searchParams.get('c')) : '')
    } catch (e) {}
    return f.url
  }
  // the page's own copy of how a file is read (Safari kept an older zip.js without RTZip.open: "open is not a function",
  // 1 Nov): through the site first, the file's own address if that does not answer
  function zipOpen(f) {
    var get = function (u) { return fetch(u, { mode: 'cors', cache: 'no-store', credentials: 'omit' }) }
    return get(f.url).then(function (r) {
      if (r.ok && r.body && !/text\/html/.test(r.headers.get('content-type') || '')) return r
      return f.alt && f.alt !== f.url ? get(f.alt) : r
    }, function (er) { if (f.alt && f.alt !== f.url) return get(f.alt); throw er })
  }
  function zipWorker() {
    if (SAFARI || !window.RTZip || !('serviceWorker' in navigator) || !window.ReadableStream || !window.TransformStream) return Promise.resolve(null)
    return navigator.serviceWorker.register('/zip-sw.js?v=3', { scope: '/__zip/', updateViaCache: 'none' }).then(function (reg) {
      var sw = reg.active || reg.waiting || reg.installing
      if (!sw) return null
      if (sw.state === 'activated') return sw
      return new Promise(function (ok) {
        var t = setTimeout(function () { ok(null) }, 8000)
        sw.addEventListener('statechange', function () { if (sw.state === 'activated') { clearTimeout(t); ok(sw) } else if (sw.state === 'redundant') { clearTimeout(t); ok(null) } })
      })
    }).catch(function () { return null })
  }
  // a link with many files gets the worker ready while they look at the list, so the click starts at once
  var zipSw = null
  function zipSoon() { if (!zipSw && gotFiles.length > 1) zipSw = zipWorker() }
  // one .zip made by roartransfer.com itself (cloudflare/worker.js /__zipall): the files' tokens and tickets go there in
  // a form, and what comes back is saved by the browser like any download, with its own progress. Only for files that
  // come through roar-transfer-get (R2); false when one does not, so the older ways take over.
  function zipServer(list, fail) {
    var job = []
    for (var i = 0; i < list.length; i++) {
      try {
        var u = new URL(list[i].url), t = u.searchParams.get('t') || ''
        if (!/\/functions\/v1\/roar-transfer-get$/.test(u.pathname) || u.searchParams.get('dl') !== '1' || !/^[A-Za-z0-9]{6,32}$/.test(t) || !(Number(list[i].size) >= 0)) return false
        job.push({ t: t, c: u.searchParams.get('c') || '', name: list[i].name || 'file', size: Number(list[i].size) })
      } catch (e) { return false }
    }
    if (job.length > 900) return false
    var fr = document.createElement('iframe'); fr.hidden = true; fr.name = 'rtzip' + Date.now().toString(36)
    document.body.appendChild(fr)
    // a download leaves the frame empty; words in it are the site saying why there is no zip
    fr.addEventListener('load', function () {
      var txt = ''
      try { txt = (fr.contentDocument && fr.contentDocument.body && fr.contentDocument.body.textContent || '').trim() } catch (e) {}
      if (txt) fail(txt.slice(0, 140))
    })
    var fm = document.createElement('form'); fm.method = 'post'; fm.action = '/__zipall'; fm.target = fr.name; fm.hidden = true
    var inp = document.createElement('input'); inp.type = 'hidden'; inp.name = 'j'; inp.value = JSON.stringify({ name: zipName(), files: job })
    fm.appendChild(inp); document.body.appendChild(fm); fm.submit(); fm.remove()
    zipLabel(w('zGo'))
    setTimeout(function () { zipping = false; zipLabel() }, 8000)
    setTimeout(function () { fr.remove() }, 6 * 3600 * 1000)
    return true
  }
  async function zipAll() {
    if (zipping) return
    var list = gotFiles.filter(function (f) { return !f.used })
    if (!list.length) return
    if (list.length === 1 || !window.RTZip) { oneByOne(list); return }
    var total = list.reduce(function (n, f) { return n + Number(f.size || 0) }, 0) || 1
    var files = list.map(function (f) { return { name: f.name || 'file', url: zipSrc(f), alt: f.url, size: Number(f.size) } })
    var count = function () { list.forEach(function (f) { if (!f.counted) countHit(f.token, true) }) }
    var fail = async function (er) {
      zipping = false; zipLabel()
      if (await rtAsk(w('zFail') + (er ? '\n(' + er + ')' : ''))) oneByOne(list)
    }
    zipping = true
    var sw = await (zipSw || (zipSw = zipWorker()))
    if (sw) {
      var id = Math.random().toString(36).slice(2) + Date.now().toString(36)
      var ch = new MessageChannel(), ping = null, fr = null
      var stop = function () { clearInterval(ping); setTimeout(function () { if (fr) fr.remove() }, 4000); zipping = false; zipLabel() }
      var ready = await new Promise(function (ok) {
        var t = setTimeout(function () { ok(false) }, 4000)
        ch.port1.onmessage = function (m) {
          var d = m.data || {}
          if (d.ok) { clearTimeout(t); ok(true) }
          else if (d.bytes) zipLabel(w('zPrep')(Math.min(99, Math.floor(d.bytes / total * 100))))
          else if (d.done) stop()
          else if (d.error) { stop(); fail(d.error) }
        }
        sw.postMessage({ zip: true, id: id, name: zipName(), files: files }, [ch.port2])
      })
      if (ready) {
        zipLabel(w('zGo'))
        // the browser stops an idle worker; a word every 10 s keeps it going while the zip is made
        ping = setInterval(function () { try { sw.postMessage({ ping: 1 }) } catch (er) {} }, 10000)
        fr = document.createElement('iframe'); fr.hidden = true
        fr.src = '/__zip/' + id + '/' + encodeURIComponent(zipName())
        document.body.appendChild(fr)
        count()
        return
      }
    }
    // no worker (Safari): the site itself makes the zip, any size (Alex, 13 Dec: past 2 GB it went one by one)
    if (zipServer(list, fail)) { count(); return }
    // no worker: in memory, when it fits
    if (total > ZIP_MEM) { zipping = false; oneByOne(list); return }
    try {
      zipLabel(w('zPrep')(0))
      var rd = RTZip.stream(files, zipOpen, function (n) { zipLabel(w('zPrep')(Math.min(99, Math.floor(n / total * 100)))) }).getReader()
      var parts = []
      for (;;) { var c = await rd.read(); if (c.done) break; parts.push(c.value) }
      var url = URL.createObjectURL(new Blob(parts, { type: 'application/zip' }))
      var a = document.createElement('a'); a.href = url; a.download = zipName(); document.body.appendChild(a); a.click(); a.remove()
      setTimeout(function () { URL.revokeObjectURL(url) }, 60000)
      count(); zipping = false; zipLabel()
    } catch (er) { fail(er && er.message) }
  }
  // after a download, a card that invites them to send their own (Alex, 22 Oct), a moment later so it does not jump
  function sendBack() {
    if (!$('get-back').hidden) return
    setTimeout(function () { $('get-back').hidden = false; $('get-send').hidden = true }, 1500)
  }
  if (getting) {
    show('v-get')
    // Download all (Alex, 1 Nov: "many files: show each one, but Download all as a zip"): one .zip of every file left
    $('get-go').addEventListener('click', function (e) {
      sendBack()
      if (gotFiles.length === 1) { if (gotFiles[0].used) { e.preventDefault(); return } if (!gotFiles[0].counted) countHit(gotFiles[0].token, true); return }
      e.preventDefault()
      zipAll()
    })
    $('get-list').addEventListener('click', function (e) { var p = e.target.closest('.getpl'); if (p) { var f = gotFiles[+p.dataset.n]; if (isCur(f)) audToggle(); else audLoad(f, true); return } var a = e.target.closest('.getdl'); if (a) { countHit(gotFiles[+a.dataset.n].token, true); sendBack() } })
    $('get-fold').addEventListener('click', function (e) {
      var a = e.target.closest('.gf-dl')
      if (a) { var f0 = gotFiles[+a.dataset.n]; if (f0 && !f0.counted) countHit(f0.token, true); sendBack(); return }
      var p = e.target.closest('.gf-pic.open'); if (p) { gfOpen(gotFiles[+p.dataset.n]); return }
      var k = e.target.closest('[data-gk]'); if (k) { gfs.k = gfs.k === k.dataset.gk ? '' : k.dataset.gk; gfBar(); gfBody(); return }
      var m = e.target.closest('[data-gm]'); if (m) { gfs.mode = m.dataset.gm; gfKeep(); gfBar(); gfBody(); return }
    })
    $('get-fold').addEventListener('input', function (e) {
      if (e.target.id === 'gf-q') { gfs.q = e.target.value; gfBody(); return }
      if (e.target.id === 'gf-rng') { gfs.tw = +e.target.value; var g = $('get-fold').querySelector('.gf-grid'); if (g) g.style.setProperty('--gf-tw', gfs.tw + 'px') }
    })
    $('get-fold').addEventListener('change', function (e) { if (e.target.id === 'gf-rng') gfKeep() })
    $('get-pwf').addEventListener('submit', function (e) { e.preventDefault(); getPw = $('get-pw').value; if (getPw) { $('get-pwf').hidden = true; load() } })
    // Report abuse (Alex, 21 Oct): anyone can flag a transfer; the admins get an email (roartransfer-r2 'report')
    $('get-rep').addEventListener('click', function () {
      var why = window.prompt(w('repAsk'), ''); if (why == null) return
      var b = $('get-rep'); b.disabled = true
      bridge({ action: 'report', token: getToken, reason: why }).then(function () { b.querySelector('span').textContent = w('repDone') }).catch(function () { b.disabled = false })
    })
    $('get-eye').addEventListener('click', function () { $('get-pw').type = $('get-pw').type === 'password' ? 'text' : 'password' })
    load()
  }

  // ---- Pro (Alex, 23 Oct: "make my account Pro, so we add things there and see them") ----
  // the admins are Pro, and later whoever pays; roartransfer-r2 'pro' says so and gives what is theirs
  var PT = {
    en: {
      rxH: 'Receive files', rxN: 'Anyone can send you files on this page, without an account: up to 20 GB a file, kept 30 days.',
      copy: 'Copy link', copied: 'Copied', edit: 'Edit', save: 'Save', name: 'The name people see (e.g. The Mad Lions)', got: 'Received',
      noneGot: 'Nothing received yet. Your page’s link is in Settings: send it to someone and their files show up here.', open: 'Open', setUp: 'Pick a name for your page',
      files: function (n) { return n === 1 ? '1 file' : nf(n) + ' files' },
      drH: function (n) { return 'Send files to <b>' + esc(n) + '</b>.' }, drSub: 'No account needed. Up to 20 GB a file.',
      drB: 'Drop your files here', drS: 'or click to choose them', drMore: 'Add more files', from: 'Your name', mail: 'Your email (optional, so they can answer)',
      msg: 'Message (optional)', go: 'Send', noName: 'Write your name, so they know who sent it.', tooBig: 'Up to 20 GB a file.',
      ok: function (n) { return '<b>Sent.</b> ' + esc(n) + ' got an email with your files.' }, again: 'Send more files',
      gone: 'This page does not take files.', limit: 'Too many files from here today. Try again tomorrow.',
      pkH: 'What Pro gives', plFree: 'Free',
      stAdmin: 'Pro, lifetime (you are an admin)', mineSub: 'Everything you sent, from here, RoarMail and your chats.', stEver: 'Pro, lifetime', stUntil: function (d) { return 'Pro until ' + d },
      pkRx: 'Receive files: your own page, up to 20 GB a file, kept 30 days', pkDl: 'Unlimited downloads',
      make: 'Make Pro', trial: 'Pro Trial', remove: 'Remove', giveAgain: 'Give again', admin: 'Admin · always', ever: 'Lifetime', until: function (d) { return 'Until ' + d },
      ended: function (d) { return 'Ended ' + d }, accMail: 'Email of the account', none: 'No one is Pro yet.',
      sure: function (n) { return 'Remove Pro from ' + n + '? Their page stops taking files.' },
      pkGb: '500 GB for your Studio and transfers, up to 200 GB in one transfer', pkDays: 'Links as long as your subscription, up to 3 months', pkBrand: 'Your name, logo and backgrounds',
      pkEdit: 'Change expiry or password after sending', pkStats: 'Who opened and downloaded, when, from where', pkResume: 'Uploads resume after a lost connection',
      bH: 'Your brand', bN: 'Your name, logo and backgrounds on the pages people open from your links, and on your Receive-files page.',
      bName: 'Your name or company (e.g. The Mad Lions)', bLogo: 'Logo', bBgs: 'Backgrounds (up to 8, one shows at random)', bAdd: 'Add', bSaved: 'Saved.', bBgN: 'backgrounds', bNone: 'Not set',
      bBig: 'Pictures can be up to 10 MB.', pwLat: 'For the password use Latin letters, numbers and symbols, so it opens in every browser.', details: 'Details', expT: 'Expires', pwNew: 'New password (empty keeps it as it is)', pwOff: 'Remove password',
      pwT: 'Password', pwHas: 'On', pwNo: 'None', pwSet: 'Add a password', pwChange: 'Type a new one', payOff: 'Off', actT: 'Activity',
      saveC: 'Save changes', locked: 'Has a password', payT: 'Locked until paid', payOn: 'Awaiting payment', noEv: 'Not opened yet.', evOpen: 'Opened', evDl: 'Downloaded', maxT: function (d) { return 'At most until ' + d },
      bgSub: 'The pictures behind every page; one shows at random on each visit. Pro accounts can use their own on their links.', bgAsk: 'Remove this background?', bgOff: 'Turn off (keep it)', bgOn: 'Turn back on',
      'h.all': 'Every <b>transfer</b>.', 's.all': 'Every file sent, newest first; tap an account under Accounts to see only theirs.',
      'h.acc': 'The <b>accounts</b>.', 's.acc': 'Who signed up or sent from RoarTransfer, and how much each one sent.',
      'h.pro': 'The <b>Pros</b>.', 's.pro': 'Make an account Pro for a month, a year or for life, or take it away.',
      'h.bg': 'The <b>backgrounds</b>.', 's.bg': 'The pictures behind every page; one shows at random on each visit.',
      dsH: 'The <b>design</b>.', dsSub: 'The frames, the letters and the menu of the whole site. You see each change here at once; Save puts it on for everyone.', 'ad.ds': 'Design',
      webH: 'The <b>website</b>.', webSub: 'Who visits roartransfer.com: no cookies, no addresses, your own visits left out.',
      wVis: 'visitors', wViews: 'page views', wToday: function (v, n) { return 'today · ' + n + ' views' }, wNow: 'here right now', wWeek: 'last 7 days',
      wRet: 'came back another day', wPer: function (n) { return n + ' pages a visitor' }, wNone: 'No visits counted yet.',
      wNoSql: 'The counter is not in the database yet: run supabase/site-stats.sql in Supabase.',
      pages: { home: 'Home (send)', link: 'A download link', receive: 'A Receive-files page', about: 'About', el: 'Home in Greek', privacy: 'Privacy', terms: 'Terms', 'wetransfer-alternative': 'WeTransfer alternative', iphone: 'Send to iPhone', 'el/iphone': 'Send to iPhone (Greek)', 'el/wetransfer-alternative': 'WeTransfer alternative (Greek)' }
    },
    el: {
      rxH: 'Λήψη αρχείων', rxN: 'Οποιοσδήποτε σου στέλνει αρχεία σε αυτή τη σελίδα, χωρίς λογαριασμό: ως 20 GB το αρχείο, μένουν 30 μέρες.',
      copy: 'Αντιγραφή link', copied: 'Αντιγράφηκε', edit: 'Αλλαγή', save: 'Αποθήκευση', name: 'Το όνομα που βλέπουν (π.χ. The Mad Lions)', got: 'Ήρθαν',
      noneGot: 'Δεν ήρθε τίποτα ακόμα. Το link της σελίδας σου είναι στις Ρυθμίσεις: στείλ’ το σε κάποιον και τα αρχεία του θα εμφανιστούν εδώ.', open: 'Άνοιγμα', setUp: 'Διάλεξε όνομα για τη σελίδα σου',
      files: function (n) { return n === 1 ? '1 αρχείο' : nf(n) + ' αρχεία' },
      drH: function (n) { return 'Στείλε αρχεία στο <b>' + esc(n) + '</b>.' }, drSub: 'Χωρίς λογαριασμό. Ως 20 GB το αρχείο.',
      drB: 'Άφησε τα αρχεία σου εδώ', drS: 'ή πάτα για να τα διαλέξεις', drMore: 'Πρόσθεσε κι άλλα', from: 'Το όνομά σου', mail: 'Το email σου (προαιρετικά, για να σου απαντήσουν)',
      msg: 'Μήνυμα (προαιρετικά)', go: 'Αποστολή', noName: 'Γράψε το όνομά σου, για να ξέρουν ποιος το έστειλε.', tooBig: 'Ως 20 GB το αρχείο.',
      ok: function (n) { return '<b>Στάλθηκε.</b> Το ' + esc(n) + ' πήρε email με τα αρχεία σου.' }, again: 'Στείλε κι άλλα',
      gone: 'Αυτή η σελίδα δεν δέχεται αρχεία.', limit: 'Πάρα πολλά αρχεία από εδώ σήμερα. Δοκίμασε ξανά αύριο.',
      pkH: 'Τι δίνει το Pro', plFree: 'Free',
      stAdmin: 'Pro, lifetime (είσαι διαχειριστής)', mineSub: 'Ό,τι έστειλες, από εδώ, το RoarMail και τις συνομιλίες σου.', stEver: 'Pro, lifetime', stUntil: function (d) { return 'Pro ως ' + d },
      pkRx: 'Λήψη αρχείων: δική σου σελίδα, ως 20 GB το αρχείο, μένουν 30 μέρες', pkDl: 'Απεριόριστα κατεβάσματα',
      make: 'Κάνε Pro', trial: 'Pro Trial', remove: 'Αφαίρεση', giveAgain: 'Δώσε ξανά', admin: 'Διαχειριστής · για πάντα', ever: 'Lifetime', until: function (d) { return 'Ως ' + d },
      ended: function (d) { return 'Έληξε ' + d }, accMail: 'Email του λογαριασμού', none: 'Κανείς δεν είναι Pro ακόμα.',
      sure: function (n) { return 'Να αφαιρεθεί το Pro από ' + n + '; Η σελίδα του σταματά να δέχεται αρχεία.' },
      pkGb: '500 GB για το Studio και τις αποστολές σου, ως 200 GB σε μία αποστολή', pkDays: 'Links όσο κρατά η συνδρομή σου, ως 3 μήνες', pkBrand: 'Το όνομα, το λογότυπο και τα φόντα σου',
      pkEdit: 'Αλλαγή λήξης ή κωδικού μετά την αποστολή', pkStats: 'Ποιος άνοιξε και κατέβασε, πότε, από πού', pkResume: 'Το ανέβασμα συνεχίζει αν κοπεί η σύνδεση',
      bH: 'Το brand σου', bN: 'Το όνομα, το λογότυπο και τα φόντα σου στις σελίδες που ανοίγουν από τα links σου και στη σελίδα Λήψης αρχείων.',
      bName: 'Το όνομά σου ή της εταιρείας (π.χ. The Mad Lions)', bLogo: 'Λογότυπο', bBgs: 'Φόντα (ως 8, ένα εμφανίζεται τυχαία)', bAdd: 'Προσθήκη', bSaved: 'Αποθηκεύτηκε.', bBgN: 'φόντα', bNone: 'Δεν έχει οριστεί',
      bBig: 'Οι εικόνες μπορούν να είναι ως 10 MB.', pwLat: 'Στον κωδικό βάλε λατινικά γράμματα, αριθμούς και σύμβολα, για να ανοίγει σε κάθε browser.', details: 'Λεπτομέρειες', expT: 'Λήγει', pwNew: 'Νέος κωδικός (κενό τον αφήνει ως έχει)', pwOff: 'Αφαίρεση κωδικού',
      pwT: 'Κωδικός', pwHas: 'Ναι', pwNo: 'Κανένας', pwSet: 'Βάλε κωδικό', pwChange: 'Γράψε νέο', payOff: 'Όχι', actT: 'Ιστορικό',
      saveC: 'Αποθήκευση', locked: 'Έχει κωδικό', payT: 'Κλειδωμένο ως την πληρωμή', payOn: 'Αναμονή πληρωμής', noEv: 'Δεν έχει ανοιχτεί ακόμα.', evOpen: 'Άνοιξε', evDl: 'Κατέβηκε', maxT: function (d) { return 'Το πολύ ως ' + d },
      bgSub: 'Οι εικόνες πίσω από κάθε σελίδα· μία εμφανίζεται τυχαία σε κάθε επίσκεψη. Οι Pro βάζουν τις δικές τους στα links τους.', bgAsk: 'Να αφαιρεθεί αυτό το φόντο;', bgOff: 'Απενεργοποίηση (μένει)', bgOn: 'Ενεργοποίηση ξανά',
      'h.all': 'Όλες οι <b>αποστολές</b>.', 's.all': 'Κάθε αρχείο που στάλθηκε, τα νεότερα πρώτα· πάτα έναν λογαριασμό στο Accounts για να δεις μόνο τα δικά του.',
      'h.acc': 'Οι <b>λογαριασμοί</b>.', 's.acc': 'Ποιοι γράφτηκαν ή έστειλαν από το RoarTransfer, και πόσα έστειλε ο καθένας.',
      'h.pro': 'Οι <b>Pro</b>.', 's.pro': 'Κάνε έναν λογαριασμό Pro για έναν μήνα, έναν χρόνο ή για πάντα, ή αφαίρεσέ το.',
      'h.bg': 'Τα <b>φόντα</b>.', 's.bg': 'Οι εικόνες πίσω από κάθε σελίδα· μία εμφανίζεται τυχαία σε κάθε επίσκεψη.',
      dsH: 'Ο <b>σχεδιασμός</b>.', dsSub: 'Τα πλαίσια, τα γράμματα και το μενού όλου του site. Βλέπεις κάθε αλλαγή εδώ αμέσως· το Αποθήκευση τη βάζει για όλους.', 'ad.ds': 'Design',
      webH: 'Ο <b>ιστότοπος</b>.', webSub: 'Ποιοι επισκέπτονται το roartransfer.com: χωρίς cookies, χωρίς διευθύνσεις, χωρίς τις δικές σου επισκέψεις.',
      wVis: 'επισκέπτες', wViews: 'προβολές σελίδων', wToday: function (v, n) { return 'σήμερα · ' + n + ' προβολές' }, wNow: 'εδώ αυτή τη στιγμή', wWeek: 'τελευταίες 7 μέρες',
      wRet: 'ξαναήρθαν άλλη μέρα', wPer: function (n) { return n + ' σελίδες ανά επισκέπτη' }, wNone: 'Δεν έχουν μετρηθεί επισκέψεις ακόμα.',
      wNoSql: 'Ο μετρητής δεν είναι ακόμα στη βάση: τρέξε το supabase/site-stats.sql στο Supabase.',
      pages: { home: 'Αρχική (αποστολή)', link: 'Link λήψης', receive: 'Σελίδα Λήψης αρχείων', about: 'About', el: 'Αρχική στα ελληνικά', privacy: 'Απόρρητο', terms: 'Όροι', 'wetransfer-alternative': 'Εναλλακτική του WeTransfer', iphone: 'Αποστολή σε iPhone', 'el/iphone': 'Αποστολή σε iPhone (ελληνικά)', 'el/wetransfer-alternative': 'Εναλλακτική του WeTransfer (ελληνικά)' }
    }
  }
  var pw = function (k) { return PT[lang][k] }
  var pro = null, proEd = false
  // the account's own Pro, from roartransfer-pro (until when, admin or given)
  var FNP = URL_ + '/functions/v1/roartransfer-pro'
  async function proCall(body) {
    var s0 = (await sb.auth.getSession()).data.session
    var r = await fetch(FNP, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json', Authorization: 'Bearer ' + (s0 ? s0.access_token : '') }, body: JSON.stringify(body) })
    var d = {}; try { d = await r.json() } catch (e) {}
    if (!r.ok) throw new Error(d.error || ('Error ' + r.status))
    return d
  }
  var proMe = null
  function loadPro() {
    bridge({ action: 'pro' }).then(function (d) { proKnown = true; pro = d && d.pro && viewAs !== 'free' ? d : null; if (pro && !pro.slug) proEd = true; if (tab === 'drive' && !driveOk()) go('mine'); else if (tab === 'mine' && driveOk()) go('drive'); paintPro(); paintDrive(null); navKeep(); paintBrandPage(); wearOwn(); if (drive && mine) paintMine(); if (wantDrive && tab === 'mine' && driveOk()) { wantDrive = false; go('drive') } if (wantBrand && tab === 'send' && brandOk()) { wantBrand = false; go('brand') } }).catch(function () { proKnown = true; if (tab === 'drive' && !driveOk()) go('mine'); else if (tab === 'mine' && driveOk()) go('drive'); paintPro() })
    proCall({ action: 'me' }).then(function (d) { proMe = viewAs === 'free' ? null : viewAs === 'pro' ? Object.assign({}, d, { admin: false }) : d; paintPro(); wearOwn(); paintBrandPage() }).catch(function () {})
  }
  function paintPro() {
    // a Pro's tab and title say Pro (Alex, 25 Oct)
    if (!PT) return
    var isPro = !!pro && !!user
    $('em-got-row').hidden = !isPro // only a Pro has a page people send files to
    // the PRO mark on the account at the top (Alex, 25 Oct)
    // until the answer has come the mark stays as it was last time, so the pill does not shrink and grow (Alex, 2 Dec: "it kicks")
    if (proKnown || (!user && !hope)) $('who-pro').hidden = !isPro
    // My transfers for everyone (Alex, 10 Nov: the PRO mark already says Pro)
    if (!isPro) $('mn-sub').textContent = (lang === 'el' ? EL : EN)['mn.sub'] || EN['mn.sub']
    // a Pro sees Sent and Received; everyone else only what they sent. A Pro's own things live in Settings.
    $('mine-tab').hidden = !isPro
    // the brand has its own tab since 27 Nov (Brand), so it is no longer folded away in Settings
    ;['set-rx', 'set-perks'].forEach(function (id) { $(id).hidden = !isPro }); $('set-brand').hidden = true
    paintSet()
    if (!isPro && mineT.tab !== 'sent') { mineT.tab = 'sent'; $('mine-tab').querySelectorAll('[data-f]').forEach(function (x) { x.classList.toggle('on', x.dataset.f === 'sent') }) }
    showPane(MINE, mineT.tab)
    if (!isPro) return
    var me = proMe || {}
    // what Pro gives (Alex, 25 Oct); the admin's pCloud option is never listed (Alex, 2 Nov)
    // what Pro gives as tiles with a check, two columns on a computer (Alex, 2 Nov: tidier than chips)
    $('pro-perks').innerHTML = ['pkGb', 'pkDays', 'pkDl', 'pkBrand', 'pkEdit', 'pkStats', 'pkResume', 'pkRx'].map(pw)
      .map(function (t) { return '<li><i><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i><span>' + esc(t) + '</span></li>' }).join('')
    $('pb-h').textContent = pw('bH'); $('pb-n').textContent = pw('bN')
    $('mn-sub').textContent = pw('mineSub')
    paintBrand()
    $('pro-h').textContent = pw('rxH'); $('pro-n').textContent = pw('rxN')
    var url = pro.slug ? 'roartransfer.com/u/' + pro.slug : pw('setUp')
    $('pro-link').textContent = url
    $('pro-copy').hidden = !pro.slug; $('pro-copy').querySelector('span').textContent = pw('copy')
    $('pro-edit').querySelector('span').textContent = pw('edit')
    $('pro-ed').hidden = !proEd
    $('pro-name').placeholder = pw('name'); $('pro-save').querySelector('span').textContent = pw('save')
    if (proEd && !$('pro-slug').value && document.activeElement !== $('pro-slug')) { $('pro-slug').value = pro.slug || ''; $('pro-name').value = pro.name || '' }
    $('set-perks-h').textContent = pw('pkH'); $('set-perks-n').textContent = '8'
    $('tc-got').textContent = pro.received.length ? fmtN(pro.received.length) : ''
    $('pro-list').innerHTML = pro.received.length ? pro.received.map(function (g) {
      return '<li><span class="fi"><svg><use href="#i-down"/></svg></span><span class="ft"><b>' + esc(g.sender_name) + '</b>'
        + '<small>' + (g.sender_email ? esc(g.sender_email) + ' · ' : '') + pw('files')(Number(g.files) || 0) + ' · ' + size(Number(g.bytes || 0)) + ' · ' + when(g.created_at) + '</small>'
        + (g.message ? '<span class="got-msg">' + esc(g.message) + '</span>' : '') + '</span>'
        + '<a class="pill sm" href="' + PAGE + esc(g.bundle) + '" target="_blank" rel="noopener"><svg><use href="#i-eye"/></svg><span>' + pw('open') + '</span></a></li>'
    }).join('') : note(pw('noneGot'))
  }
  $('pro-copy').addEventListener('click', function () {
    var b = $('pro-copy').querySelector('span')
    try { copyNow('https://roartransfer.com/u/' + pro.slug).then(function () { b.textContent = pw('copied'); setTimeout(paintPro, 1600) }) } catch (e) {}
  })
  $('pro-edit').addEventListener('click', function () { proEd = !proEd; $('pro-slug').value = pro.slug || ''; $('pro-name').value = pro.name || ''; paintPro() })
  $('pro-slug').addEventListener('input', function () { var v = $('pro-slug').value.toLowerCase().replace(/[^a-z0-9-]/g, ''); if (v !== $('pro-slug').value) $('pro-slug').value = v })
  $('pro-save').addEventListener('click', function () {
    $('pro-err').hidden = true; $('pro-save').disabled = true
    bridge({ action: 'pro-set', slug: $('pro-slug').value, name: $('pro-name').value }).then(function (d) {
      $('pro-save').disabled = false; pro.slug = d.slug; pro.name = d.name; proEd = false; paintPro()
    }).catch(function (e) { $('pro-save').disabled = false; $('pro-err').textContent = e.message; $('pro-err').hidden = false })
  })

  // ---- Settings (Alex, 10 Nov: "make a Settings section somewhere and put things in there") ----
  // the gear at the top: the account, the emails, and for a Pro their page, their brand and what Pro gives
  function paintSet() {
    $('set-mail').textContent = user ? user.email || '' : ''
    var isPro = !!pro && !!user, me = proMe || {}
    $('set-plan').textContent = !isPro ? pw('plFree') : me.admin ? pw('stAdmin') : me.until ? pw('stUntil')(dayY(me.until)) : pw('stEver')
    $('set-probadge').hidden = !isPro
    $('set-btn').setAttribute('aria-label', (lang === 'el' ? EL : EN)['set.h'] || 'Settings'); $('set-btn').title = $('set-btn').getAttribute('aria-label')
  }
  function setOpen() { paintSet(); $('sm').hidden = false; document.documentElement.classList.add('lm-on') }
  function setClose() { $('sm').hidden = true; if ($('lm').hidden) document.documentElement.classList.remove('lm-on') }
  // one Settings page for the whole site since 2 Dec (Alex: "one page, grouped"): it lives with Studio's, at /studio/#settings
  $('set-btn').addEventListener('click', function () { if (!oneLink('/studio/#settings')) location.href = '/studio/#settings' })
  $('sm').addEventListener('click', function (e) { if (e.target.closest('[data-smx]')) setClose() })
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('sm').hidden) setClose() })
  $('set-out').addEventListener('click', function () { if (busy) return; setClose(); sb.auth.signOut({ scope: 'local' }) })
  // Your brand and What Pro gives stay folded until asked for, so the window stays short
  function fold(btn, body) {
    $(btn).addEventListener('click', function () {
      var open = $(body).hidden
      $(body).hidden = !open; $(btn).classList.toggle('open', open); $(btn).setAttribute('aria-expanded', open ? 'true' : 'false')
    })
  }
  fold('set-perks-t', 'pro-perks'); fold('set-brand-t', 'set-brand-b')

  // ---- Admin > Pro (Alex, 25 Oct: "give me somewhere to make someone Pro") ----
  var admPro = { list: null, months: '1' }
  var dayY = function (d) { return new Date(d).toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: 'numeric' }) }
  function proIds() { var o = {}; (admPro.list || []).forEach(function (p) { if (p.pro) o[p.id] = 1 }); return o }
  function loadAdmPro() {
    if (!isAdmin) return
    proCall({ action: 'list' }).then(function (d) { admPro.list = d.people || []; paintAdmPro(); paintAcc() })
      .catch(function (e) { $('adm-pro-err').textContent = e.message; $('adm-pro-err').hidden = false })
  }
  function paintAdmPro() {
    if (!admPro) return
    $('adm-pro-mail').placeholder = pw('accMail')
    var l = admPro.list
    if (!l) { $('adm-pro').innerHTML = loading; $('adm-pro-n').textContent = ''; return }
    $('adm-pro-n').textContent = $('tc-pro').textContent = fmtN(l.filter(function (p) { return p.pro }).length)
    $('adm-pro').innerHTML = l.length ? l.map(function (p) {
      var st = p.admin ? '<i class="pro">' + pw('admin') + '</i>' : p.pro ? '<i class="pro">' + (p.until ? pw('until')(dayY(p.until)) : pw('ever')) + '</i>' : '<i class="bad">' + pw('ended')(dayY(p.until)) + '</i>'
      var btn = p.admin ? '' : p.pro ? '<button type="button" class="pill sm bad" data-rmpro="' + esc(p.id) + '"><span>' + pw('remove') + '</span></button>'
        : '<button type="button" class="pill sm" data-mkpro="' + esc(p.id) + '"><span>' + pw('giveAgain') + '</span></button>'
      return '<li>' + av(p) + '<span class="ft"><b>' + esc(nameOf(p)) + '</b><small>' + esc(p.email) + (p.slug ? ' · roartransfer.com/u/' + esc(p.slug) : '') + '</small>'
        + '<span class="chips">' + st + '</span></span>' + btn + '</li>'
    }).join('') : note(pw('none'))
  }
  function grantPro(who, btn, months) {
    $('adm-pro-err').hidden = true
    if (btn) btn.disabled = true
    proCall(Object.assign({ action: 'grant', months: months || Number(admPro.months) }, months ? { trial: true } : {}, who)).then(function (d) {
      // Pro Trial: the email with the gift went (roartransfer-pro sendTrial), or say it did not
      if (months && d && d.mailed === false) alert(w('trialNoMail'))
      if (btn) btn.disabled = false
      $('adm-pro-mail').value = ''; loadAdmPro()
    }).catch(function (e) { if (btn) btn.disabled = false; $('adm-pro-err').textContent = e.message; $('adm-pro-err').hidden = false; if (months) alert(e.message) })
  }
  segs('adm-pro-seg', function (f) { admPro.months = f })
  $('adm-pro-go').addEventListener('click', function () {
    var m = $('adm-pro-mail').value.trim()
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(m)) { $('adm-pro-err').textContent = w('badMail'); $('adm-pro-err').hidden = false; return }
    grantPro({ email: m }, $('adm-pro-go'))
  })
  $('adm-pro-mail').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('adm-pro-go').click() })
  $('adm-pro').addEventListener('click', async function (e) {
    var mk = e.target.closest('[data-mkpro]'), rm = e.target.closest('[data-rmpro]')
    if (mk) grantPro({ id: mk.dataset.mkpro }, mk)
    if (rm) {
      var p = (admPro.list || []).filter(function (x) { return x.id === rm.dataset.rmpro })[0]
      if (!p || !await rtAsk(pw('sure')(nameOf(p)))) return
      rm.disabled = true
      proCall({ action: 'revoke', id: p.id }).then(loadAdmPro).catch(function (er) { rm.disabled = false; $('adm-pro-err').textContent = er.message; $('adm-pro-err').hidden = false })
    }
  })

  // ---- the Receive-files page itself (roartransfer.com/u/<name>): drop files, your name, Send ----
  var inb = { name: '', files: [], done: false, gone: false }
  var DROP_MAX = 20 * GB
  function paintDrop() {
    $('dr-h').innerHTML = inb.gone ? pw('gone') : inb.name ? pw('drH')(inb.name) : ''
    $('dr-sub').textContent = inb.gone ? '' : pw('drSub')
    $('dr-form').hidden = inb.gone || inb.done; $('dr-done').hidden = !inb.done
    var has = inb.files.length > 0
    $('dr-b').textContent = has ? pw('drMore') : pw('drB'); $('dr-s').textContent = pw('drS')
    $('dr-drop').classList.toggle('has', has)
    $('dr-list').hidden = !has; $('dr-opts').hidden = !has; $('dr-go').hidden = !has; $('dr-agree').hidden = !has
    $('dr-list').innerHTML = inb.files.map(function (f, n) {
      return '<li><span class="fi"><svg><use href="#' + icon(f.type) + '"/></svg></span><span class="ft"><b>' + esc(f.name) + '</b><small' + (f.size > DROP_MAX ? ' class="bad"' : '') + '>' + size(f.size) + (f.size > DROP_MAX ? ' · ' + pw('tooBig') : '') + '</small></span>'
        + '<button type="button" class="x" data-n="' + n + '" aria-label="' + w('remove') + '"><svg><use href="#i-x"/></svg></button></li>'
    }).join('')
    $('dr-from').placeholder = pw('from'); $('dr-mail').placeholder = pw('mail'); $('dr-msg').placeholder = pw('msg')
    $('dr-go').querySelector('span').textContent = pw('go')
    $('dr-go').disabled = inb.files.some(function (f) { return f.size > DROP_MAX })
    $('dr-again').querySelector('span').textContent = pw('again')
    if (inb.done) $('dr-ok').innerHTML = pw('ok')(inb.name)
  }
  function dropAdd(list) { [].slice.call(list || []).forEach(function (f) { if (!inb.files.some(function (x) { return x.name === f.name && x.size === f.size })) inb.files.push(f) }); paintDrop() }
  $('dr-drop').addEventListener('click', function () { $('dr-pick').click() })
  $('dr-pick').addEventListener('change', function (e) { dropAdd(e.target.files); e.target.value = '' })
  ;['dragenter', 'dragover'].forEach(function (k) { $('dr-drop').addEventListener(k, function (e) { e.preventDefault(); $('dr-drop').classList.add('over') }) })
  $('dr-drop').addEventListener('dragleave', function () { $('dr-drop').classList.remove('over') })
  $('dr-drop').addEventListener('drop', function (e) { e.preventDefault(); $('dr-drop').classList.remove('over'); dropAdd(dropped(e.dataTransfer)) })
  $('dr-list').addEventListener('click', function (e) { var b = e.target.closest('.x'); if (b) { inb.files.splice(+b.dataset.n, 1); paintDrop() } })
  $('dr-again').addEventListener('click', function () { inb.done = false; inb.files = []; $('dr-msg').value = ''; paintDrop() })
  $('dr-go').addEventListener('click', async function () {
    if (busy || !inb.files.length) return
    var who = $('dr-from').value.trim()
    if (!who) { $('dr-err').textContent = pw('noName'); $('dr-err').hidden = false; $('dr-from').focus(); return }
    $('dr-err').hidden = true
    // the same upload as Send (16 MB pieces straight to R2), each file marked for this page
    files = inb.files.slice(); busy = true; stopped = false; sent = []; errs = []
    show('v-up'); progress(0)
    var before = 0
    for (var i = 0; i < files.length; i++) {
      if (stopped) break
      try { sent.push(await upOne(files[i], before)) } catch (e) {
        if (stopped || e.message === 'cancelled') break
        errs.push(files[i].name + ': ' + (e.limit ? pw('limit') : e.message === 'offline' ? w('offline') : e.message))
        if (e.limit) break
      }
      before += files[i].size; progress(before)
    }
    if (sent.length && !stopped) {
      try { await bridge({ action: 'inbox-send', inbox: dropSlug, tokens: sent.map(function (m) { return m.token }), name: who, email: $('dr-mail').value, message: $('dr-msg').value }); inb.done = true; inb.files = [] }
      catch (e) { errs.push(e.message) }
    }
    busy = false; files = []
    show('v-drop'); paintDrop()
    if (errs.length) { $('dr-form').hidden = false; $('dr-done').hidden = !inb.done; $('dr-err').textContent = errs.join(' · '); $('dr-err').hidden = false }
  })
  if (dropping) {
    var rb2 = document.querySelector('meta[name="robots"]'); if (rb2) rb2.content = 'noindex, nofollow'
    show('v-drop'); paintDrop()
    bridge({ action: 'inbox-info', inbox: dropSlug }).then(function (d) { inb.name = d.name; useBrand(d.brand, 'dr'); paintDrop() }).catch(function () { inb.gone = true; useBrand(null, 'dr'); paintDrop() })
  }

  // one of Alex's pictures behind the card, a new one each visit (Alex, 20 Oct; kept here in stills/, nothing from
  // elsewhere). A picture from one of our films can carry t / k / v to name the film at the top, with a link to it.
  var STILLS = [{ f: 'salon.webp' }, { f: 'shoes.webp' }, { f: 'tartan.webp' }, { f: 'corridor.webp' }, { f: 'sunflower.webp' }, { f: 'silhouette.webp' }]
  // (since 25 Oct the list lives in Admin > Backgrounds; these are only what shows if it cannot be read)
  loadSiteBgs()

  var saved = ''
  try { saved = localStorage.getItem('roartransfer.lang') || '' } catch (e) {}
  // the visitor's own language (Alex, 10 Nov): Greek for a Greek browser, or for someone in Greece or Cyprus
  var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '' } catch (e) {}
  var greek = (navigator.languages || [navigator.language || '']).some(function (l) { return /^el\b/i.test(l || '') }) || /^(Europe\/Athens|Asia\/Nicosia|Europe\/Nicosia)$/.test(tz)
  setLang(saved || (greek ? 'el' : 'en'))
  if (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) document.querySelectorAll('.ios-tip').forEach(function (x) { x.hidden = false })
  siteHit()
  // a kept sign-in opens its page at once (Alex, 5 Dec: coming back to Send the frame popped in a moment late): the account kept
  // on this device is used for the first frame, and the sign-in's own answer follows (signed out, it goes to the sign-in page)
  if (hope && !user && !getting && !dropping) {
    try {
      var ks = JSON.parse(localStorage.getItem('roarme-auth-2') || 'null'), ku = ks && (ks.user || (ks.currentSession && ks.currentSession.user))
      if (ku && ku.id && view === 'v-wait' && !codeDue(ks.user ? ks : ks.currentSession)) { user = ku; $('who-mail').textContent = ku.email || ''; signedIn() }
    } catch (e) {}
  }
})()
