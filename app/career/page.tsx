
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Circle,
  ClipboardList,
  FileText,
  GraduationCap,
  Lightbulb,
  Mail,
  Network,
  Plus,
  Search,
  Target,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

const EMAIL = "clubtunisiengeniecivil@gmail.com";
const STORAGE_KEY = "ctgc-career-workspace-v1";

type ApplicationStatus = "saved" | "applied" | "interview" | "rejected" | "accepted";

type Application = {
  id: string;
  company: string;
  position: string;
  date: string;
  status: ApplicationStatus;
  notes: string;
};

type Goal = {
  id: string;
  title: string;
  done: boolean;
};

type WorkspaceData = {
  applications: Application[];
  goals: Goal[];
  checklist: boolean[];
};

const initialData: WorkspaceData = {
  applications: [],
  goals: [],
  checklist: [],
};

const translations = {
  fr: {
    back: "Retour à l'accueil",
    nav: "Espace carrière",
    eyebrow: "CTGC · CARRIÈRE & PRODUCTIVITÉ",
    title: "Construisez votre avenir professionnel.",
    subtitle: "Un espace pratique pour organiser vos candidatures, suivre vos objectifs et préparer votre évolution dans le secteur du génie civil.",
    explore: "Accéder à mon espace",
    contact: "Contacter le CTGC",
    workspace: "VOTRE ESPACE PERSONNEL",
    workspaceTitle: "Prenez votre parcours en main.",
    workspaceText: "Organisez vos démarches professionnelles et suivez votre progression depuis un seul espace.",
    applications: "Candidatures",
    goals: "Objectifs",
    completed: "Objectifs atteints",
    checklistProgress: "CV et portfolio",
    trackerTitle: "Suivi des candidatures",
    trackerText: "Gardez une trace des entreprises contactées et de l'avancement de vos candidatures.",
    company: "Entreprise",
    companyPlaceholder: "Nom de l'entreprise",
    position: "Poste recherché",
    positionPlaceholder: "Ex. Technicien supérieur en génie civil",
    applicationDate: "Date",
    status: "Statut",
    notes: "Notes (facultatif)",
    notesPlaceholder: "Contact, lien de l'offre, prochaine étape...",
    addApplication: "Ajouter la candidature",
    noApplications: "Aucune candidature enregistrée.",
    noApplicationsNote: "Ajoutez votre première candidature pour commencer le suivi.",
    saved: "À examiner",
    applied: "Candidature envoyée",
    interview: "Entretien",
    rejected: "Refusée",
    accepted: "Acceptée",
    delete: "Supprimer",
    goalsTitle: "Mes objectifs professionnels",
    goalsText: "Définissez des objectifs concrets et suivez leur réalisation.",
    goalPlaceholder: "Ex. Préparer mon portfolio AutoCAD",
    addGoal: "Ajouter",
    noGoals: "Aucun objectif pour le moment.",
    goalDone: "Terminé",
    goalPending: "À faire",
    checklistTitle: "Préparer mon CV et mon portfolio",
    checklistText: "Utilisez cette liste pour vérifier que votre dossier professionnel est prêt.",
    checklist: [
      "Coordonnées professionnelles à jour",
      "Titre et objectif professionnel clairs",
      "Formation et diplômes présentés",
      "Expériences et stages détaillés",
      "Compétences techniques et logiciels",
      "Projets académiques et réalisations",
      "Portfolio avec visuels et descriptions",
      "Orthographe et mise en page vérifiées",
    ],
    interviewTitle: "Préparer un entretien",
    interviewText: "Une préparation structurée vous aide à présenter votre profil avec clarté et confiance.",
    interviewSteps: [
      "Renseignez-vous sur l'entreprise et ses projets.",
      "Préparez une présentation personnelle de 60 à 90 secondes.",
      "Révisez les notions techniques liées au poste.",
      "Préparez des exemples concrets tirés de vos projets ou stages.",
      "Préparez deux ou trois questions pertinentes à poser.",
      "Vérifiez l'heure, le lieu ou le lien de l'entretien.",
    ],
    productivityTitle: "Méthode de progression hebdomadaire",
    productivityText: "Une méthode simple pour avancer régulièrement sans disperser vos efforts.",
    productivitySteps: [
      { title: "Planifier", text: "Choisissez trois priorités professionnelles pour la semaine." },
      { title: "Produire", text: "Réservez des créneaux pour les candidatures, les formations et les projets." },
      { title: "Évaluer", text: "À la fin de la semaine, mesurez vos progrès et ajustez vos priorités." },
    ],
    resourcesTitle: "Développez votre potentiel",
    resourcesText: "Les domaines essentiels pour construire un profil professionnel solide.",
    resources: [
      { title: "CV et portfolio", text: "Présentez vos compétences, vos stages et vos projets de façon professionnelle." },
      { title: "Recherche d'emploi", text: "Structurez votre recherche de stages et d'opportunités professionnelles." },
      { title: "Entretiens", text: "Préparez votre présentation, vos réponses et vos exemples techniques." },
      { title: "Orientation", text: "Explorez les métiers du bâtiment, des travaux publics et des bureaux d'études." },
      { title: "Réseau professionnel", text: "Développez vos relations avec les étudiants et les professionnels du secteur." },
      { title: "Compétences", text: "Renforcez vos compétences numériques, techniques et transversales." },
    ],
    opportunityTitle: "Opportunités professionnelles",
    opportunityText: "Les stages et offres d'emploi seront publiés dans cet espace lorsqu'ils auront été vérifiés par le CTGC.",
    noListings: "Aucune offre vérifiée n'est actuellement publiée.",
    noListingsNote: "Consultez régulièrement cet espace pour découvrir les prochaines annonces.",
    localNotice: "Vos données sont enregistrées dans ce navigateur uniquement. Elles ne sont pas encore synchronisées avec votre compte CTGC.",
    joinTitle: "Faites évoluer votre parcours avec le CTGC.",
    joinText: "Rejoignez une communauté qui encourage l'apprentissage, les échanges et le développement professionnel.",
    joinButton: "Découvrir l'adhésion",
    contactButton: "Contacter le CTGC",
    footerText: "Club Tunisien du Génie Civil — Construire ensemble l'avenir du génie civil.",
    footerLinks: "Liens utiles",
    about: "À propos",
    departments: "Départements",
    events: "Événements",
    membership: "Adhésion",
    contactLink: "Contact",
    emptyField: "Veuillez renseigner l'entreprise et le poste.",
    emptyGoal: "Veuillez saisir un objectif.",
  },
  en: {
    back: "Back to home",
    nav: "Career Hub",
    eyebrow: "CTGC · CAREER & PRODUCTIVITY",
    title: "Build your professional future.",
    subtitle: "A practical workspace to organize applications, track goals and prepare for your development in the civil engineering industry.",
    explore: "Open my workspace",
    contact: "Contact CTGC",
    workspace: "YOUR PERSONAL WORKSPACE",
    workspaceTitle: "Take control of your career.",
    workspaceText: "Organize your professional activities and track your progress in one place.",
    applications: "Applications",
    goals: "Goals",
    completed: "Goals completed",
    checklistProgress: "CV and portfolio",
    trackerTitle: "Application tracker",
    trackerText: "Keep track of companies you contact and the progress of your applications.",
    company: "Company",
    companyPlaceholder: "Company name",
    position: "Position",
    positionPlaceholder: "e.g. Civil Engineering Technician",
    applicationDate: "Date",
    status: "Status",
    notes: "Notes (optional)",
    notesPlaceholder: "Contact, job link, next step...",
    addApplication: "Add application",
    noApplications: "No applications recorded yet.",
    noApplicationsNote: "Add your first application to start tracking your progress.",
    saved: "To review",
    applied: "Applied",
    interview: "Interview",
    rejected: "Rejected",
    accepted: "Accepted",
    delete: "Delete",
    goalsTitle: "My career goals",
    goalsText: "Set concrete objectives and track your progress.",
    goalPlaceholder: "e.g. Prepare my AutoCAD portfolio",
    addGoal: "Add",
    noGoals: "No goals yet.",
    goalDone: "Completed",
    goalPending: "To do",
    checklistTitle: "Prepare my CV and portfolio",
    checklistText: "Use this checklist to make sure your professional application is ready.",
    checklist: [
      "Up-to-date professional contact details",
      "Clear professional title and objective",
      "Education and qualifications included",
      "Internships and experience described",
      "Technical skills and software listed",
      "Academic projects and achievements included",
      "Portfolio with visuals and descriptions",
      "Spelling and layout checked",
    ],
    interviewTitle: "Prepare for an interview",
    interviewText: "Structured preparation helps you present your profile clearly and confidently.",
    interviewSteps: [
      "Research the company and its projects.",
      "Prepare a 60–90 second personal introduction.",
      "Review technical topics relevant to the position.",
      "Prepare concrete examples from projects or internships.",
      "Prepare two or three relevant questions to ask.",
      "Check the interview time, location or meeting link.",
    ],
    productivityTitle: "A weekly progress method",
    productivityText: "A simple method to make consistent progress without spreading your efforts too thin.",
    productivitySteps: [
      { title: "Plan", text: "Choose three professional priorities for the week." },
      { title: "Execute", text: "Schedule time for applications, learning and projects." },
      { title: "Review", text: "Measure your progress at the end of the week and adjust your priorities." },
    ],
    resourcesTitle: "Develop your potential",
    resourcesText: "The essential areas for building a strong professional profile.",
    resources: [
      { title: "CV and portfolio", text: "Present your skills, internships and projects professionally." },
      { title: "Job search", text: "Structure your search for internships and professional opportunities." },
      { title: "Interviews", text: "Prepare your introduction, answers and technical examples." },
      { title: "Career orientation", text: "Explore roles in construction, public works and engineering consultancies." },
      { title: "Professional network", text: "Build connections with students and industry professionals." },
      { title: "Skills development", text: "Strengthen your digital, technical and transferable skills." },
    ],
    opportunityTitle: "Professional opportunities",
    opportunityText: "Internships and job openings will be published here once verified by CTGC.",
    noListings: "There are currently no verified opportunities published.",
    noListingsNote: "Check this space regularly for future announcements.",
    localNotice: "Your data is stored only in this browser. It is not yet synchronized with your CTGC account.",
    joinTitle: "Develop your career with CTGC.",
    joinText: "Join a community that encourages learning, collaboration and professional development.",
    joinButton: "Explore membership",
    contactButton: "Contact CTGC",
    footerText: "Tunisian Civil Engineering Club — Building the future of civil engineering together.",
    footerLinks: "Useful links",
    about: "About",
    departments: "Departments",
    events: "Events",
    membership: "Membership",
    contactLink: "Contact",
    emptyField: "Please enter both the company and position.",
    emptyGoal: "Please enter a goal.",
  },
  ar: {
    back: "العودة إلى الرئيسية",
    nav: "فضاء المسار المهني",
    eyebrow: "النادي التونسي للهندسة المدنية · المسار المهني والتطوير",
    title: "ابنِ مستقبلك المهني.",
    subtitle: "فضاء عملي لتنظيم الترشحات ومتابعة الأهداف والاستعداد للتطور المهني في قطاع الهندسة المدنية.",
    explore: "الدخول إلى فضائي",
    contact: "اتصل بالنادي",
    workspace: "فضاؤك الشخصي",
    workspaceTitle: "تحكّم في مسارك المهني.",
    workspaceText: "نظّم أنشطتك المهنية وتابع تقدمك من مكان واحد.",
    applications: "الترشحات",
    goals: "الأهداف",
    completed: "الأهداف المحققة",
    checklistProgress: "السيرة الذاتية وملف الأعمال",
    trackerTitle: "متابعة الترشحات",
    trackerText: "تابع المؤسسات التي تواصلت معها وتقدم ترشحاتك.",
    company: "المؤسسة",
    companyPlaceholder: "اسم المؤسسة",
    position: "الخطة أو الوظيفة",
    positionPlaceholder: "مثال: تقني سامي في الهندسة المدنية",
    applicationDate: "التاريخ",
    status: "الحالة",
    notes: "ملاحظات (اختياري)",
    notesPlaceholder: "جهة الاتصال، رابط العرض، الخطوة القادمة...",
    addApplication: "إضافة الترشح",
    noApplications: "لا توجد ترشحات مسجلة.",
    noApplicationsNote: "أضف أول ترشح للبدء في متابعة تقدمك.",
    saved: "للمراجعة",
    applied: "تم إرسال الترشح",
    interview: "مقابلة",
    rejected: "مرفوض",
    accepted: "مقبول",
    delete: "حذف",
    goalsTitle: "أهدافي المهنية",
    goalsText: "حدّد أهدافاً واضحة وتابع مدى تقدمك في تحقيقها.",
    goalPlaceholder: "مثال: إعداد ملف أعمال AutoCAD",
    addGoal: "إضافة",
    noGoals: "لا توجد أهداف حالياً.",
    goalDone: "مكتمل",
    goalPending: "قيد الإنجاز",
    checklistTitle: "إعداد السيرة الذاتية وملف الأعمال",
    checklistText: "استعمل هذه القائمة للتأكد من جاهزية ملفك المهني.",
    checklist: [
      "تحديث معلومات الاتصال المهنية",
      "تحديد عنوان وهدف مهني واضح",
      "إدراج التكوين والشهادات",
      "تقديم التربصات والخبرات",
      "ذكر المهارات التقنية والبرمجيات",
      "إدراج المشاريع الأكاديمية والإنجازات",
      "إعداد ملف أعمال بالصور والوصف",
      "مراجعة اللغة والتنسيق",
    ],
    interviewTitle: "الاستعداد لمقابلة العمل",
    interviewText: "يساعدك التحضير المنظم على تقديم نفسك بثقة ووضوح.",
    interviewSteps: [
      "اجمع معلومات حول المؤسسة ومشاريعها.",
      "حضّر تعريفاً بنفسك في دقيقة إلى دقيقة ونصف.",
      "راجع المواضيع التقنية المرتبطة بالوظيفة.",
      "حضّر أمثلة واقعية من مشاريعك أو تربصاتك.",
      "حضّر سؤالين أو ثلاثة لطرحها على المسؤول.",
      "تأكد من توقيت ومكان المقابلة أو رابط الاجتماع.",
    ],
    productivityTitle: "منهجية للتقدم أسبوعياً",
    productivityText: "طريقة بسيطة للتقدم بانتظام دون تشتيت الجهود.",
    productivitySteps: [
      { title: "التخطيط", text: "اختر ثلاثة أولويات مهنية لهذا الأسبوع." },
      { title: "التنفيذ", text: "خصص وقتاً للترشحات والتكوين والمشاريع." },
      { title: "التقييم", text: "قيّم تقدمك في نهاية الأسبوع وعدّل أولوياتك." },
    ],
    resourcesTitle: "طوّر قدراتك",
    resourcesText: "مجالات أساسية لبناء ملف مهني قوي.",
    resources: [
      { title: "السيرة الذاتية وملف الأعمال", text: "قدّم مهاراتك وتربصاتك ومشاريعك بطريقة مهنية." },
      { title: "البحث عن عمل", text: "نظّم بحثك عن التربصات والفرص المهنية." },
      { title: "المقابلات", text: "حضّر تقديمك وإجاباتك وأمثلتك التقنية." },
      { title: "التوجيه المهني", text: "اكتشف مهن البناء والأشغال العامة ومكاتب الدراسات." },
      { title: "العلاقات المهنية", text: "وسّع علاقاتك مع الطلبة ومهنيي القطاع." },
      { title: "تطوير المهارات", text: "عزّز مهاراتك الرقمية والتقنية والشخصية." },
    ],
    opportunityTitle: "الفرص المهنية",
    opportunityText: "سيتم نشر عروض التربص والشغل في هذا الفضاء بعد التثبت منها من قبل النادي.",
    noListings: "لا توجد حالياً فرص مؤكدة منشورة.",
    noListingsNote: "تابع هذا الفضاء للاطلاع على الإعلانات القادمة.",
    localNotice: "يتم حفظ بياناتك في هذا المتصفح فقط، ولا تتم مزامنتها حالياً مع حسابك في النادي.",
    joinTitle: "طوّر مسارك المهني مع النادي.",
    joinText: "انضم إلى مجتمع يشجع التعلم والتعاون والتطور المهني.",
    joinButton: "اكتشف العضوية",
    contactButton: "اتصل بالنادي",
    footerText: "النادي التونسي للهندسة المدنية — نبني معاً مستقبل الهندسة المدنية.",
    footerLinks: "روابط مفيدة",
    about: "من نحن",
    departments: "الأقسام",
    events: "الفعاليات",
    membership: "العضوية",
    contactLink: "اتصل بنا",
    emptyField: "يرجى إدخال اسم المؤسسة والوظيفة.",
    emptyGoal: "يرجى إدخال هدف.",
  },
};

const statusValues: ApplicationStatus[] = [
  "saved",
  "applied",
  "interview",
  "rejected",
  "accepted",
];

export default function CareerPage() {
  const { language } = useLanguage();
  const lang = language === "en" || language === "ar" ? language : "fr";
  const t = translations[lang];
  const isRTL = lang === "ar";
  const Arrow = isRTL ? ArrowLeft : ArrowRight;

  const [data, setData] = useState<WorkspaceData>(initialData);
  const [ready, setReady] = useState(false);
  const [company, setCompany] = useState("");
  const [position, setPosition] = useState("");
  // Not browser-dependent, so it's safe to compute during the initial render
  // instead of inside an effect.
  const [applicationDate, setApplicationDate] = useState("");
  const [applicationStatus, setApplicationStatus] =
    useState<ApplicationStatus>("saved");
  const [notes, setNotes] = useState("");
  const [goalTitle, setGoalTitle] = useState("");

  useEffect(() => {
    // `localStorage` can only be read on the client, after hydration, so this
    // still has to run from an effect. Deferring the resulting setState calls
    // to a microtask (rather than calling them synchronously in the effect
    // body) keeps them out of the effect's synchronous render pass.
    void Promise.resolve().then(() => {
      setApplicationDate(new Date().toISOString().slice(0, 10));
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as Partial<WorkspaceData>;
          setData({
            applications: Array.isArray(parsed.applications) ? parsed.applications : [],
            goals: Array.isArray(parsed.goals) ? parsed.goals : [],
            checklist: Array.isArray(parsed.checklist) ? parsed.checklist : [],
          });
        }
      } catch {
        setData(initialData);
      } finally {
        setReady(true);
      }
    });
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Keep the workspace usable if browser storage is unavailable.
    }
  }, [data, ready]);

  const addApplication = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!company.trim() || !position.trim()) {
      window.alert(t.emptyField);
      return;
    }

    const application: Application = {
      id: crypto.randomUUID(),
      company: company.trim(),
      position: position.trim(),
      date: applicationDate,
      status: applicationStatus,
      notes: notes.trim(),
    };

    setData((current) => ({
      ...current,
      applications: [application, ...current.applications],
    }));

    setCompany("");
    setPosition("");
    setNotes("");
    setApplicationStatus("saved");
  };

  const updateApplicationStatus = (id: string, status: ApplicationStatus) => {
    setData((current) => ({
      ...current,
      applications: current.applications.map((item) =>
        item.id === id ? { ...item, status } : item
      ),
    }));
  };

  const deleteApplication = (id: string) => {
    setData((current) => ({
      ...current,
      applications: current.applications.filter((item) => item.id !== id),
    }));
  };

  const addGoal = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!goalTitle.trim()) {
      window.alert(t.emptyGoal);
      return;
    }

    setData((current) => ({
      ...current,
      goals: [
        ...current.goals,
        { id: crypto.randomUUID(), title: goalTitle.trim(), done: false },
      ],
    }));
    setGoalTitle("");
  };

  const toggleGoal = (id: string) => {
    setData((current) => ({
      ...current,
      goals: current.goals.map((goal) =>
        goal.id === id ? { ...goal, done: !goal.done } : goal
      ),
    }));
  };

  const deleteGoal = (id: string) => {
    setData((current) => ({
      ...current,
      goals: current.goals.filter((goal) => goal.id !== id),
    }));
  };

  const toggleChecklist = (index: number) => {
    setData((current) => {
      const checklist = [...current.checklist];
      checklist[index] = !checklist[index];
      return { ...current, checklist };
    });
  };

  const completedGoals = data.goals.filter((goal) => goal.done).length;
  const checklistCount = t.checklist.filter((_, index) => data.checklist[index]).length;
  const statusLabel = (status: ApplicationStatus) => t[status];

  const cardClass =
    "rounded-2xl border border-slate-200 bg-white p-6 shadow-sm";
  const fieldClass =
    "w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#B58A3B] focus:ring-2 focus:ring-[#D4AD61]/20";

  return (
    <main dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/images/ctgc-logo.png.png"
              alt="CTGC"
              width={48}
              height={48}
              className="h-11 w-11 object-contain"
            />
            <div>
              <p className="text-sm font-black tracking-wide text-[#10284A]">CTGC</p>
              <p className="text-[10px] font-semibold tracking-wider text-slate-500">{t.nav}</p>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link href="/" className="hidden items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#C49A45] sm:flex">
              {isRTL ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}
              {t.back}
            </Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-[#10284A] text-white">
        <div className="absolute -right-24 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -bottom-52 -left-20 h-[30rem] w-[30rem] rounded-full border border-white/10" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-5 py-24 lg:grid-cols-[1.3fr_0.7fr] lg:items-center lg:px-8 lg:py-32">
          <div>
            <p className="mb-6 text-xs font-bold tracking-[0.2em] text-[#E1BD70]">{t.eyebrow}</p>
            <h1 className="max-w-3xl text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">{t.title}</h1>
            <p className="mt-7 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">{t.subtitle}</p>
            <div className="mt-10 flex flex-wrap gap-4">
              <a href="#workspace" className="inline-flex items-center gap-3 rounded-lg bg-[#D4AD61] px-6 py-3.5 text-sm font-bold text-[#10284A] transition hover:bg-[#E6C77F]">
                {t.explore}<Arrow size={17} />
              </a>
              <Link href="/contact" className="inline-flex items-center gap-3 rounded-lg border border-white/30 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/10">
                {t.contact}<ArrowUpRight size={17} />
              </Link>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-sm">
            <div className="absolute -inset-5 rounded-3xl border border-[#D4AD61]/30" />
            <div className="relative rounded-3xl border border-white/10 bg-white/[0.06] p-8 shadow-2xl backdrop-blur">
              <div className="mb-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D4AD61] text-[#10284A]">
                <BriefcaseBusiness size={32} />
              </div>
              <p className="text-xs font-bold tracking-[0.2em] text-[#D4AD61]">CTGC</p>
              <h2 className="mt-3 text-2xl font-extrabold leading-snug">{t.workspaceTitle}</h2>
              <div className="mt-8 space-y-4">
                {[Building2, Target, GraduationCap].map((Icon, index) => (
                  <div key={index} className="flex items-center gap-3 border-t border-white/10 pt-4">
                    <Icon className="text-[#D4AD61]" size={21} />
                    <div className="h-2 flex-1 rounded-full bg-white/10">
                      <div className="h-2 rounded-full bg-[#D4AD61]" style={{ width: `${85 - index * 18}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="workspace" className="scroll-mt-24 bg-slate-50 py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="mb-10">
            <p className="text-xs font-bold tracking-[0.2em] text-[#B58A3B]">{t.workspace}</p>
            <h2 className="mt-3 text-3xl font-black text-[#10284A] sm:text-4xl">{t.workspaceTitle}</h2>
            <p className="mt-3 max-w-2xl leading-7 text-slate-600">{t.workspaceText}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: t.applications, value: data.applications.length, icon: BriefcaseBusiness },
              { label: t.goals, value: data.goals.length, icon: Target },
              { label: t.completed, value: completedGoals, icon: CheckCircle2 },
              { label: t.checklistProgress, value: `${checklistCount}/${t.checklist.length}`, icon: ClipboardList },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-600">{stat.label}</p>
                  <stat.icon className="text-[#B58A3B]" size={21} />
                </div>
                <p className="mt-3 text-3xl font-black text-[#10284A]">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            <section className={cardClass}>
              <div className="mb-6">
                <h3 className="text-xl font-extrabold text-[#10284A]">{t.trackerTitle}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{t.trackerText}</p>
              </div>

              <form onSubmit={addApplication} className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold text-slate-700">
                  {t.company}
                  <input className={`${fieldClass} mt-2`} value={company} onChange={(e) => setCompany(e.target.value)} placeholder={t.companyPlaceholder} />
                </label>
                <label className="text-sm font-semibold text-slate-700">
                  {t.position}
                  <input className={`${fieldClass} mt-2`} value={position} onChange={(e) => setPosition(e.target.value)} placeholder={t.positionPlaceholder} />
                </label>
                <label className="text-sm font-semibold text-slate-700">
                  {t.applicationDate}
                  <input type="date" className={`${fieldClass} mt-2`} value={applicationDate} onChange={(e) => setApplicationDate(e.target.value)} />
                </label>
                <label className="text-sm font-semibold text-slate-700">
                  {t.status}
                  <select className={`${fieldClass} mt-2`} value={applicationStatus} onChange={(e) => setApplicationStatus(e.target.value as ApplicationStatus)}>
                    {statusValues.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
                  </select>
                </label>
                <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
                  {t.notes}
                  <textarea className={`${fieldClass} mt-2 min-h-20`} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t.notesPlaceholder} />
                </label>
                <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#10284A] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#193D6B] sm:col-span-2">
                  <Plus size={17} />{t.addApplication}
                </button>
              </form>

              <div className="mt-8 space-y-3">
                {data.applications.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                    <BriefcaseBusiness className="mx-auto text-[#B58A3B]" size={28} />
                    <p className="mt-3 font-bold text-[#10284A]">{t.noApplications}</p>
                    <p className="mt-1 text-sm text-slate-500">{t.noApplicationsNote}</p>
                  </div>
                ) : data.applications.map((item) => (
                  <article key={item.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h4 className="font-extrabold text-[#10284A]">{item.position}</h4>
                        <p className="mt-1 text-sm text-slate-600">{item.company}</p>
                        <p className="mt-1 text-xs text-slate-400">{item.date}</p>
                      </div>
                      <button type="button" onClick={() => deleteApplication(item.id)} aria-label={t.delete} className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600">
                        <Trash2 size={17} />
                      </button>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs font-bold text-[#B58A3B]">{statusLabel(item.status)}</span>
                      <select aria-label={t.status} className="rounded-lg border border-slate-200 px-3 py-2 text-xs" value={item.status} onChange={(e) => updateApplicationStatus(item.id, e.target.value as ApplicationStatus)}>
                        {statusValues.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
                      </select>
                    </div>
                    {item.notes && <p className="mt-3 border-t border-slate-100 pt-3 text-sm leading-6 text-slate-600">{item.notes}</p>}
                  </article>
                ))}
              </div>
            </section>

            <section className={cardClass}>
              <div className="mb-6">
                <h3 className="text-xl font-extrabold text-[#10284A]">{t.goalsTitle}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{t.goalsText}</p>
              </div>
              <form onSubmit={addGoal} className="flex gap-2">
                <input className={fieldClass} value={goalTitle} onChange={(e) => setGoalTitle(e.target.value)} placeholder={t.goalPlaceholder} />
                <button type="submit" aria-label={t.addGoal} className="shrink-0 rounded-lg bg-[#10284A] px-4 text-white transition hover:bg-[#193D6B]">
                  <Plus size={20} />
                </button>
              </form>
              <div className="mt-6 space-y-3">
                {data.goals.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">{t.noGoals}</p>
                ) : data.goals.map((goal) => (
                  <div key={goal.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                    <button type="button" onClick={() => toggleGoal(goal.id)} aria-label={goal.done ? t.goalPending : t.goalDone} className={`shrink-0 ${goal.done ? "text-emerald-600" : "text-slate-300 hover:text-[#B58A3B]"}`}>
                      {goal.done ? <CheckCircle2 size={21} /> : <Circle size={21} />}
                    </button>
                    <span className={`min-w-0 flex-1 text-sm font-medium ${goal.done ? "text-slate-400 line-through" : "text-slate-700"}`}>{goal.title}</span>
                    <button type="button" onClick={() => deleteGoal(goal.id)} aria-label={t.delete} className="shrink-0 p-1 text-slate-400 hover:text-red-600">
                      <X size={17} />
                    </button>
                  </div>
                ))}
              </div>
              {data.goals.length > 0 && (
                <div className="mt-6">
                  <div className="mb-2 flex justify-between text-xs font-semibold text-slate-500">
                    <span>{t.completed}</span><span>{completedGoals}/{data.goals.length}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-[#D4AD61] transition-all" style={{ width: `${(completedGoals / data.goals.length) * 100}%` }} />
                  </div>
                </div>
              )}
            </section>
          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            <section className={cardClass}>
              <div className="mb-6">
                <div className="flex items-center gap-3">
                  <FileText className="text-[#B58A3B]" size={24} />
                  <h3 className="text-xl font-extrabold text-[#10284A]">{t.checklistTitle}</h3>
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-600">{t.checklistText}</p>
              </div>
              <div className="space-y-3">
                {t.checklist.map((item, index) => (
                  <button key={index} type="button" onClick={() => toggleChecklist(index)} className="flex w-full items-start gap-3 rounded-lg p-2 text-start transition hover:bg-slate-50">
                    {data.checklist[index] ? <CheckCircle2 size={19} className="mt-0.5 shrink-0 text-emerald-600" /> : <Circle size={19} className="mt-0.5 shrink-0 text-slate-300" />}
                    <span className={`text-sm leading-6 ${data.checklist[index] ? "text-slate-400 line-through" : "text-slate-700"}`}>{item}</span>
                  </button>
                ))}
              </div>
              <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-[#D4AD61] transition-all" style={{ width: `${(checklistCount / t.checklist.length) * 100}%` }} />
              </div>
            </section>

            <section className={cardClass}>
              <div className="mb-6">
                <div className="flex items-center gap-3">
                  <Users className="text-[#B58A3B]" size={24} />
                  <h3 className="text-xl font-extrabold text-[#10284A]">{t.interviewTitle}</h3>
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-600">{t.interviewText}</p>
              </div>
              <ol className="space-y-4">
                {t.interviewSteps.map((step, index) => (
                  <li key={index} className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#10284A] text-xs font-bold text-[#D4AD61]">{index + 1}</span>
                    <p className="text-sm leading-6 text-slate-600">{step}</p>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <p className="mt-6 rounded-xl border border-[#E7D8B7] bg-[#FBF8F1] p-4 text-xs leading-6 text-slate-600">
            {t.localNotice}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-24">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <h2 className="text-3xl font-black text-[#10284A] sm:text-4xl">{t.resourcesTitle}</h2>
          <p className="mt-4 leading-7 text-slate-600">{t.resourcesText}</p>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {t.resources.map((resource, index) => {
            const icons = [FileText, Search, Users, GraduationCap, Network, Lightbulb];
            const Icon = icons[index];
            return (
              <article key={resource.title} className="rounded-2xl border border-slate-200 p-6 transition hover:-translate-y-1 hover:border-[#D4AD61] hover:shadow-lg">
                <Icon size={27} className="text-[#B58A3B]" />
                <h3 className="mt-5 text-lg font-extrabold text-[#10284A]">{resource.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">{resource.text}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="bg-[#F5F2EB] py-20 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 lg:grid-cols-2 lg:items-center lg:px-8">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-[#A47A2E]">CTGC · OPPORTUNITÉS</p>
            <h2 className="mt-5 text-3xl font-black leading-tight text-[#10284A] sm:text-4xl">{t.opportunityTitle}</h2>
            <p className="mt-5 leading-8 text-slate-600">{t.opportunityText}</p>
          </div>
          <div className="rounded-2xl border border-[#D9C9A7] bg-white p-8 shadow-sm">
            <BriefcaseBusiness size={30} className="text-[#A47A2E]" />
            <h3 className="mt-6 text-xl font-extrabold text-[#10284A]">{t.noListings}</h3>
            <p className="mt-3 text-sm leading-7 text-slate-600">{t.noListingsNote}</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-12 text-center text-3xl font-black text-[#10284A] sm:text-4xl">{t.productivityTitle}</h2>
          <p className="mb-8 text-center leading-7 text-slate-600">{t.productivityText}</p>
          <div className="grid gap-5 md:grid-cols-3">
            {t.productivitySteps.map((step, index) => (
              <article key={step.title} className="rounded-2xl border border-slate-200 p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#10284A] text-lg font-black text-[#D4AD61]">{index + 1}</div>
                <h3 className="mt-5 font-extrabold text-[#10284A]">{step.title}</h3>
                <p className="mt-2 text-sm leading-7 text-slate-600">{step.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#10284A] px-5 py-20 text-center text-white lg:py-24">
        <div className="mx-auto max-w-3xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D4AD61] text-[#10284A]"><Network size={31} /></div>
          <h2 className="mt-7 text-3xl font-black leading-tight sm:text-4xl">{t.joinTitle}</h2>
          <p className="mx-auto mt-5 max-w-2xl leading-8 text-slate-300">{t.joinText}</p>
          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <Link href="/membership" className="inline-flex items-center gap-3 rounded-lg bg-[#D4AD61] px-6 py-3.5 text-sm font-bold text-[#10284A] transition hover:bg-[#E6C77F]">{t.joinButton}<Arrow size={17} /></Link>
            <Link href="/contact" className="inline-flex items-center gap-3 rounded-lg border border-white/30 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/10">{t.contactButton}<Mail size={17} /></Link>
          </div>
        </div>
      </section>

      <footer className="bg-[#0A1B32] px-5 py-12 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-2 lg:grid-cols-3">
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <Image src="/images/ctgc-logo.png.png" alt="CTGC" width={44} height={44} className="h-10 w-10 object-contain" />
              <span className="text-xl font-black tracking-wider">CTGC</span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-7 text-slate-400">{t.footerText}</p>
          </div>
          <div>
            <h3 className="font-bold text-[#D4AD61]">{t.footerLinks}</h3>
            <div className="mt-5 grid grid-cols-2 gap-3 text-sm text-slate-300">
              <Link href="/about" className="hover:text-[#D4AD61]">{t.about}</Link>
              <Link href="/departments" className="hover:text-[#D4AD61]">{t.departments}</Link>
              <Link href="/events" className="hover:text-[#D4AD61]">{t.events}</Link>
              <Link href="/membership" className="hover:text-[#D4AD61]">{t.membership}</Link>
              <Link href="/contact" className="hover:text-[#D4AD61]">{t.contactLink}</Link>
            </div>
          </div>
          <div>
            <h3 className="font-bold text-[#D4AD61]">{t.contactLink}</h3>
            <a href={`mailto:${EMAIL}`} className="mt-5 inline-flex items-center gap-2 text-sm text-slate-300 transition hover:text-[#D4AD61]">
              <Mail size={16} />{EMAIL}
            </a>
          </div>
        </div>
        <div className="mx-auto mt-10 max-w-7xl border-t border-white/10 pt-6 text-center text-xs text-slate-500">
          © 2026 CTGC. {t.footerText}
        </div>
      </footer>
    </main>
  );
}
