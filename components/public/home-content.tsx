
"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  Lightbulb,
  Network,
  Target,
  Users,
  BriefcaseBusiness,
  Globe2,
  Handshake,
  Camera,
  Mail,
  BookOpen,
  ChevronRight,
  ImageIcon,
  Video,
  Building,
  Send,
} from "lucide-react";

import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { MobileNavigation } from "@/components/public/mobile-navigation";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function HomeContent({ authButton }: { authButton: ReactNode }) {
  const { language } = useLanguage();

  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterConsent, setNewsletterConsent] = useState(false);
  const [newsletterStatus, setNewsletterStatus] = useState<
    "idle" | "loading" | "success" | "duplicate" | "error"
  >("idle");

  const content = {
    en: {
      nav: ["About", "Departments", "Activities", "Join CTGC"],
      involved: "Get involved",
      independent: "AN INDEPENDENT CIVIL ENGINEERING COMMUNITY",
      hero1: "Engineering",
      hero2: "the future.",
      hero3: "Together.",
      intro: "Connecting civil engineering students, professionals and innovators through knowledge, collaboration and meaningful initiatives.",
      discover: "Discover CTGC",
      member: "Become a member",
      independentNote: "Independent organization · Engineering community",
      brand: "KNOWLEDGE · INNOVATION · IMPACT",
      brandTitle: "Building connections. Shaping tomorrow.",
      community: "One community",
      possibilities: "Many possibilities",
      vision: "A shared vision",
      visionText: "Advancing civil engineering",
      connected: "A connected community",
      connectedText: "People and expertise",
      innovation: "A culture of innovation",
      innovationText: "Ideas into action",
      who: "WHO WE ARE",
      aboutTitle: "More than a community. A platform for progress.",
      about1: "The Club Tunisien du Génie Civil (CTGC) is an independent organization dedicated to bringing together people who share an interest in civil engineering and its future.",
      about2: "Through technical learning, professional exchange, partnerships and collaborative projects, we aim to create opportunities for development and contribute to a stronger engineering community.",
      explore: "Explore our organization",
      organization: "OUR ORGANIZATION",
      departmentsTitle: "Six departments. One direction.",
      departmentsIntro: "Each department contributes its expertise to the development and success of the CTGC community.",
      departmentLabel: "CTGC DEPARTMENT",
      what: "WHAT WE DO",
      activitiesTitle: "Creating opportunities through action.",
      joinLabel: "BE PART OF THE COMMUNITY",
      joinTitle: "Your next opportunity starts with a connection.",
      joinText: "Interested in civil engineering, innovation and professional development? Discover the CTGC community and take part in what comes next.",
      recruitment: "Explore recruitment",
      footerText: "Club Tunisien du Génie Civil. An independent organization connecting people, knowledge and opportunities in civil engineering.",
      exploreFooter: "Explore",
      connect: "Connect",
      aboutFooter: "About CTGC",
      recruitmentFooter: "Recruitment",
      contact: "Contact us",
      login: "Member login",
      copyright: "All rights reserved.",
      slogan: "Engineering the future. Together.",
      departments: [
        ["Human Resources", "Building a strong community through talent development and team management."],
        ["Marketing & Communication", "Developing the CTGC identity and connecting our community with the world."],
        ["Partnerships", "Creating meaningful collaborations with companies and institutions."],
        ["Projects & Innovation", "Turning engineering ideas into practical projects and innovative solutions."],
        ["Events", "Organizing professional events, conferences and community experiences."],
        ["Technical & Training", "Sharing technical knowledge and developing engineering skills."],
      ],
      activities: [
        ["Engineering projects", "Discover initiatives focused on civil engineering, construction and innovation.", "PROJECTS"],
        ["Professional events", "Meet engineers, exchange ideas and participate in technical events.", "EVENTS"],
        ["Training & development", "Develop your technical and professional skills through shared learning.", "LEARNING"],
      ],
    },
    fr: {
      nav: ["À propos", "Départements", "Activités", "Rejoindre le CTGC"],
      involved: "Nous rejoindre",
      independent: "UNE COMMUNAUTÉ INDÉPENDANTE DU GÉNIE CIVIL",
      hero1: "Construisons",
      hero2: "l'avenir.",
      hero3: "Ensemble.",
      intro: "Rassembler les étudiants, les professionnels et les innovateurs du génie civil autour du savoir, de la collaboration et de projets porteurs de sens.",
      discover: "Découvrir le CTGC",
      member: "Devenir membre",
      independentNote: "Organisation indépendante · Communauté du génie civil",
      brand: "SAVOIR · INNOVATION · IMPACT",
      brandTitle: "Créer des liens. Construire demain.",
      community: "Une communauté",
      possibilities: "De nombreuses possibilités",
      vision: "Une vision commune",
      visionText: "Faire progresser le génie civil",
      connected: "Une communauté connectée",
      connectedText: "Des personnes et des compétences",
      innovation: "Une culture d'innovation",
      innovationText: "Des idées à l'action",
      who: "QUI SOMMES-NOUS",
      aboutTitle: "Plus qu'une communauté. Une plateforme de progrès.",
      about1: "Le Club Tunisien du Génie Civil (CTGC) est une organisation indépendante qui rassemble les personnes intéressées par le génie civil et son avenir.",
      about2: "À travers la formation technique, les échanges professionnels, les partenariats et les projets collaboratifs, nous souhaitons créer des opportunités de développement et contribuer à une communauté d'ingénierie plus forte.",
      explore: "Découvrir notre organisation",
      organization: "NOTRE ORGANISATION",
      departmentsTitle: "Six départements. Une seule ambition.",
      departmentsIntro: "Chaque département met son expertise au service du développement et de la réussite de la communauté CTGC.",
      departmentLabel: "DÉPARTEMENT CTGC",
      what: "NOS ACTIVITÉS",
      activitiesTitle: "Créer des opportunités par l'action.",
      joinLabel: "FAITES PARTIE DE LA COMMUNAUTÉ",
      joinTitle: "Votre prochaine opportunité commence par une rencontre.",
      joinText: "Vous vous intéressez au génie civil, à l'innovation et au développement professionnel ? Découvrez la communauté CTGC et participez à ses prochaines initiatives.",
      recruitment: "Découvrir le recrutement",
      footerText: "Club Tunisien du Génie Civil. Une organisation indépendante qui relie les personnes, les connaissances et les opportunités dans le domaine du génie civil.",
      exploreFooter: "Explorer",
      connect: "Contact",
      aboutFooter: "À propos du CTGC",
      recruitmentFooter: "Recrutement",
      contact: "Nous contacter",
      login: "Espace membre",
      copyright: "Tous droits réservés.",
      slogan: "Construisons l'avenir. Ensemble.",
      departments: [
        ["Ressources humaines", "Développer une communauté solide grâce à la gestion des talents et des équipes."],
        ["Marketing & Communication", "Développer l'identité du CTGC et connecter notre communauté au monde."],
        ["Partenariats", "Créer des collaborations constructives avec les entreprises et les institutions."],
        ["Projets & Innovation", "Transformer les idées d'ingénierie en projets concrets et solutions innovantes."],
        ["Événementiel", "Organiser des événements professionnels, des conférences et des rencontres."],
        ["Technique & Formation", "Partager les connaissances techniques et développer les compétences en ingénierie."],
      ],
      activities: [
        ["Projets d'ingénierie", "Découvrez des initiatives autour du génie civil, de la construction et de l'innovation.", "PROJETS"],
        ["Événements professionnels", "Rencontrez des ingénieurs, échangez des idées et participez à des événements techniques.", "ÉVÉNEMENTS"],
        ["Formation & développement", "Développez vos compétences techniques et professionnelles grâce à l'apprentissage partagé.", "FORMATION"],
      ],
    },
    ar: {
      nav: ["من نحن", "الأقسام", "الأنشطة", "انضم إلى النادي"],
      involved: "شارك معنا",
      independent: "مجتمع مستقل للهندسة المدنية",
      hero1: "نصنع",
      hero2: "المستقبل.",
      hero3: "معًا.",
      intro: "نجمع طلبة الهندسة المدنية والمهنيين والمبتكرين من خلال المعرفة والتعاون والمبادرات الهادفة.",
      discover: "اكتشف النادي",
      member: "كن عضوًا",
      independentNote: "منظمة مستقلة · مجتمع الهندسة المدنية",
      brand: "المعرفة · الابتكار · التأثير",
      brandTitle: "نبني الروابط ونصنع الغد.",
      community: "مجتمع واحد",
      possibilities: "إمكانات عديدة",
      vision: "رؤية مشتركة",
      visionText: "تطوير الهندسة المدنية",
      connected: "مجتمع مترابط",
      connectedText: "أفراد وخبرات",
      innovation: "ثقافة الابتكار",
      innovationText: "من الأفكار إلى الإنجاز",
      who: "من نحن",
      aboutTitle: "أكثر من مجرد مجتمع. منصة للتقدم.",
      about1: "النادي التونسي للهندسة المدنية (CTGC) منظمة مستقلة تهدف إلى جمع كل المهتمين بالهندسة المدنية ومستقبلها.",
      about2: "من خلال التكوين التقني والتبادل المهني والشراكات والمشاريع التعاونية، نسعى إلى خلق فرص للتطور والمساهمة في بناء مجتمع هندسي أقوى.",
      explore: "اكتشف هيكلنا التنظيمي",
      organization: "هيكلنا التنظيمي",
      departmentsTitle: "ستة أقسام. هدف واحد.",
      departmentsIntro: "يساهم كل قسم بخبراته في تطوير مجتمع النادي وتحقيق أهدافه.",
      departmentLabel: "قسم من أقسام النادي",
      what: "ماذا نقدم",
      activitiesTitle: "نصنع الفرص من خلال العمل.",
      joinLabel: "كن جزءًا من المجتمع",
      joinTitle: "فرصتك القادمة تبدأ بالتواصل.",
      joinText: "هل تهتم بالهندسة المدنية والابتكار والتطور المهني؟ اكتشف مجتمع النادي التونسي للهندسة المدنية وشارك في مبادراته القادمة.",
      recruitment: "اكتشف باب الانضمام",
      footerText: "النادي التونسي للهندسة المدنية. منظمة مستقلة تربط بين الأفراد والمعرفة والفرص في مجال الهندسة المدنية.",
      exploreFooter: "استكشف",
      connect: "تواصل معنا",
      aboutFooter: "عن النادي",
      recruitmentFooter: "الانضمام",
      contact: "اتصل بنا",
      login: "فضاء الأعضاء",
      copyright: "جميع الحقوق محفوظة.",
      slogan: "نصنع المستقبل. معًا.",
      departments: [
        ["الموارد البشرية", "بناء مجتمع قوي من خلال تطوير المواهب وإدارة الفرق."],
        ["التسويق والاتصال", "تطوير هوية النادي وربط مجتمعنا بالعالم."],
        ["الشراكات", "إنشاء تعاون مثمر مع الشركات والمؤسسات."],
        ["المشاريع والابتكار", "تحويل الأفكار الهندسية إلى مشاريع عملية وحلول مبتكرة."],
        ["الفعاليات", "تنظيم الفعاليات المهنية والمؤتمرات واللقاءات المجتمعية."],
        ["التقنية والتكوين", "تبادل المعرفة التقنية وتطوير المهارات الهندسية."],
      ],
      activities: [
        ["المشاريع الهندسية", "اكتشف المبادرات المتعلقة بالهندسة المدنية والبناء والابتكار.", "المشاريع"],
        ["الفعاليات المهنية", "التقِ بالمهندسين وتبادل الأفكار وشارك في الفعاليات التقنية.", "الفعاليات"],
        ["التكوين والتطوير", "طوّر مهاراتك التقنية والمهنية من خلال التعلم المشترك.", "التكوين"],
      ],
    },
  }[language];

  const extra = {
    en: {
      stats: "CTGC IN NUMBERS",
      statsTitle: "A clear structure. A shared ambition.",
      statsIntro: "A growing independent organization built around civil engineering.",
      statDepartments: "Organizational departments",
      statLanguages: "Website languages",
      statOrganization: "Independent organization",
      eventsLabel: "UPCOMING EVENTS",
      eventsTitle: "Where the community meets.",
      eventsIntro: "Our upcoming activities and events will be announced here.",
      emptyEvents: "New events are being prepared. Follow CTGC announcements to stay informed.",
      partnersLabel: "PARTNERS & SPONSORS",
      partnersTitle: "Let's build something meaningful together.",
      partnersIntro: "We welcome companies, institutions and organizations interested in supporting civil engineering initiatives.",
      partnerEmpty: "Our partner network will be presented here as collaborations are confirmed.",
      partnerButton: "Become a partner",
      benefitsLabel: "WHY JOIN CTGC?",
      benefitsTitle: "More than membership. A path to development.",
      benefits: [
        ["Technical learning", "Access opportunities to develop practical and technical knowledge."],
        ["Professional connections", "Meet students, engineers and people working in the sector."],
        ["Projects and initiatives", "Contribute to collaborative projects and community activities."],
        ["Events and exchange", "Take part in knowledge-sharing and professional experiences."],
      ],
      galleryLabel: "OUR COMMUNITY IN ACTION",
      galleryTitle: "Moments, projects and experiences.",
      galleryIntro: "A space dedicated to photos and videos from CTGC activities.",
      galleryEmpty: "Photos and videos will be published here after our activities.",
      galleryPhotos: "Photo gallery",
      galleryVideos: "Video gallery",
      leadershipLabel: "OUR STRUCTURE",
      leadershipTitle: "People working together.",
      leadershipIntro: "CTGC brings its work together through six complementary departments.",
      leadershipNote: "Leadership and department representatives will be introduced here once officially confirmed.",
      careerLabel: "CAREER & OPPORTUNITIES",
      careerTitle: "Take your next step with CTGC.",
      careerIntro: "Explore opportunities to join the organization, contribute to projects and develop your professional network.",
      careerButton: "Explore opportunities",
      newsletterLabel: "STAY CONNECTED",
      newsletterTitle: "Get CTGC updates in your inbox.",
      newsletterIntro: "Receive news about activities, training, events and opportunities.",
      emailPlaceholder: "Your email address",
      consent: "I agree to receive news and updates from CTGC.",
      subscribe: "Subscribe",
      subscribing: "Submitting...",
      newsletterSuccess: "Your subscription request has been received.",
      newsletterDuplicate: "This email address is already registered.",
      newsletterError: "Unable to submit your request. Please try again.",
      newsletterPrivacy: "Your email will only be used for CTGC updates. You can request to unsubscribe at any time.",
      newsletterRequired: "Please enter a valid email address and accept the consent statement.",
      emailLabel: "Email",
      addressLabel: "Independent organization",
      quickLinks: "Quick links",
      legal: "Information",
      privacy: "Privacy and data",
      partnerContact: "Discuss a partnership",
      noFakeEvents: "No event dates have been announced yet.",
      mediaLink: "Media",
      academyLink: "Academy",
      partnersLink: "Partners",
    },
    fr: {
      stats: "LE CTGC EN CHIFFRES",
      statsTitle: "Une structure claire. Une ambition commune.",
      statsIntro: "Une organisation indépendante construite autour du génie civil.",
      statDepartments: "Départements organisationnels",
      statLanguages: "Langues du site",
      statOrganization: "Organisation indépendante",
      eventsLabel: "ÉVÉNEMENTS À VENIR",
      eventsTitle: "Les rencontres de notre communauté.",
      eventsIntro: "Retrouvez ici les prochaines activités et les événements du CTGC.",
      emptyEvents: "De nouvelles activités sont en préparation. Suivez les annonces du CTGC pour rester informé.",
      partnersLabel: "PARTENAIRES & SPONSORS",
      partnersTitle: "Construisons ensemble des projets porteurs de sens.",
      partnersIntro: "Nous accueillons les entreprises, institutions et organisations souhaitant soutenir les initiatives du génie civil.",
      partnerEmpty: "Nos partenaires seront présentés ici au fur et à mesure de la confirmation des collaborations.",
      partnerButton: "Devenir partenaire",
      benefitsLabel: "POURQUOI REJOINDRE LE CTGC ?",
      benefitsTitle: "Plus qu'une adhésion. Un parcours de développement.",
      benefits: [
        ["Apprentissage technique", "Accéder à des opportunités pour développer ses connaissances pratiques et techniques."],
        ["Réseau professionnel", "Rencontrer des étudiants, des ingénieurs et des professionnels du secteur."],
        ["Projets et initiatives", "Contribuer à des projets collaboratifs et aux activités de la communauté."],
        ["Événements et échanges", "Participer à des expériences professionnelles et au partage des connaissances."],
      ],
      galleryLabel: "NOTRE COMMUNAUTÉ EN ACTION",
      galleryTitle: "Des moments, des projets et des expériences.",
      galleryIntro: "Un espace consacré aux photos et vidéos des activités du CTGC.",
      galleryEmpty: "Les photos et vidéos seront publiées ici après nos activités.",
      galleryPhotos: "Galerie photos",
      galleryVideos: "Galerie vidéos",
      leadershipLabel: "NOTRE STRUCTURE",
      leadershipTitle: "Des personnes qui avancent ensemble.",
      leadershipIntro: "Le CTGC organise ses activités autour de six départements complémentaires.",
      leadershipNote: "Les responsables et représentants des départements seront présentés après leur confirmation officielle.",
      careerLabel: "CARRIÈRE & OPPORTUNITÉS",
      careerTitle: "Franchissez une nouvelle étape avec le CTGC.",
      careerIntro: "Découvrez les possibilités de rejoindre l'organisation, de contribuer à des projets et de développer votre réseau professionnel.",
      careerButton: "Découvrir les opportunités",
      newsletterLabel: "RESTONS EN CONTACT",
      newsletterTitle: "Recevez les actualités du CTGC.",
      newsletterIntro: "Recevez des informations sur nos activités, formations, événements et opportunités.",
      emailPlaceholder: "Votre adresse e-mail",
      consent: "J'accepte de recevoir les actualités et informations du CTGC.",
      subscribe: "S'inscrire",
      subscribing: "Envoi en cours...",
      newsletterSuccess: "Votre demande d'inscription a bien été reçue.",
      newsletterDuplicate: "Cette adresse e-mail est déjà inscrite.",
      newsletterError: "Impossible d'envoyer votre demande. Veuillez réessayer.",
      newsletterPrivacy: "Votre adresse e-mail sera utilisée uniquement pour les actualités du CTGC. Vous pouvez demander votre désinscription à tout moment.",
      newsletterRequired: "Veuillez saisir une adresse e-mail valide et accepter le consentement.",
      emailLabel: "E-mail",
      addressLabel: "Organisation indépendante",
      quickLinks: "Liens rapides",
      legal: "Informations",
      privacy: "Confidentialité et données",
      partnerContact: "Discuter d'un partenariat",
      noFakeEvents: "Aucune date d'événement n'a encore été annoncée.",
      mediaLink: "Médiathèque",
      academyLink: "Académie",
      partnersLink: "Partenaires",
    },
    ar: {
      stats: "النادي بالأرقام",
      statsTitle: "هيكل واضح وطموح مشترك.",
      statsIntro: "منظمة مستقلة تجمع المهتمين بمجال الهندسة المدنية.",
      statDepartments: "أقسام تنظيمية",
      statLanguages: "لغات للموقع",
      statOrganization: "منظمة مستقلة",
      eventsLabel: "الفعاليات القادمة",
      eventsTitle: "مساحات يلتقي فيها مجتمعنا.",
      eventsIntro: "سيتم الإعلان هنا عن الأنشطة والفعاليات القادمة للنادي.",
      emptyEvents: "نعمل على إعداد أنشطة جديدة. تابع إعلانات النادي للبقاء على اطلاع.",
      partnersLabel: "الشركاء والرعاة",
      partnersTitle: "لنبنِ مشاريع هادفة معًا.",
      partnersIntro: "نرحب بالشركات والمؤسسات والمنظمات الراغبة في دعم مبادرات الهندسة المدنية.",
      partnerEmpty: "سيتم عرض شركائنا هنا بعد تأكيد التعاونات الرسمية.",
      partnerButton: "كن شريكًا",
      benefitsLabel: "لماذا تنضم إلى النادي؟",
      benefitsTitle: "أكثر من عضوية. مسار للتطور.",
      benefits: [
        ["التعلم التقني", "فرص لتطوير المعارف والمهارات التقنية والتطبيقية."],
        ["العلاقات المهنية", "التواصل مع الطلبة والمهندسين والمهنيين في القطاع."],
        ["المشاريع والمبادرات", "المساهمة في المشاريع التعاونية وأنشطة المجتمع."],
        ["الفعاليات والتبادل", "المشاركة في التجارب المهنية وتبادل المعرفة."],
      ],
      galleryLabel: "مجتمعنا في الميدان",
      galleryTitle: "لحظات ومشاريع وتجارب.",
      galleryIntro: "مساحة مخصصة لصور وفيديوهات أنشطة النادي.",
      galleryEmpty: "سيتم نشر الصور والفيديوهات هنا بعد تنظيم الأنشطة.",
      galleryPhotos: "معرض الصور",
      galleryVideos: "معرض الفيديو",
      leadershipLabel: "هيكلنا التنظيمي",
      leadershipTitle: "أفراد يعملون معًا.",
      leadershipIntro: "ينظم النادي أعماله من خلال ستة أقسام متكاملة.",
      leadershipNote: "سيتم تقديم المسؤولين وممثلي الأقسام بعد تأكيد تعييناتهم رسميًا.",
      careerLabel: "المسار المهني والفرص",
      careerTitle: "ابدأ خطوتك القادمة مع النادي.",
      careerIntro: "اكتشف فرص الانضمام إلى المنظمة والمساهمة في المشاريع وتطوير شبكة علاقاتك المهنية.",
      careerButton: "اكتشف الفرص",
      newsletterLabel: "ابقَ على تواصل",
      newsletterTitle: "استقبل أخبار النادي عبر بريدك الإلكتروني.",
      newsletterIntro: "تابع أخبار الأنشطة والتكوين والفعاليات والفرص.",
      emailPlaceholder: "عنوان بريدك الإلكتروني",
      consent: "أوافق على تلقي أخبار وتحديثات النادي.",
      subscribe: "اشترك",
      subscribing: "جارٍ الإرسال...",
      newsletterSuccess: "تم استلام طلب اشتراكك بنجاح.",
      newsletterDuplicate: "هذا البريد الإلكتروني مسجل بالفعل.",
      newsletterError: "تعذر إرسال طلبك. يرجى المحاولة مرة أخرى.",
      newsletterPrivacy: "سيتم استخدام بريدك الإلكتروني لإرسال أخبار النادي فقط. يمكنك طلب إلغاء الاشتراك في أي وقت.",
      newsletterRequired: "يرجى إدخال بريد إلكتروني صحيح والموافقة على بيان الاشتراك.",
      emailLabel: "البريد الإلكتروني",
      addressLabel: "منظمة مستقلة",
      quickLinks: "روابط سريعة",
      legal: "معلومات",
      privacy: "الخصوصية والبيانات",
      partnerContact: "ناقش فرصة شراكة",
      noFakeEvents: "لم يتم الإعلان عن مواعيد للفعاليات بعد.",
      mediaLink: "الإعلام",
      academyLink: "الأكاديمية",
      partnersLink: "الشركاء",
    },
  }[language];

  const departmentIcons = [
    Users,
    Globe2,
    BriefcaseBusiness,
    Lightbulb,
    CalendarDays,
    GraduationCap,
  ];

  const activityIcons = [Building2, CalendarDays, GraduationCap];
  const benefitIcons = [BookOpen, Network, Lightbulb, CalendarDays];

  async function handleNewsletterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const email = newsletterEmail.trim().toLowerCase();

    if (
      !email ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !newsletterConsent
    ) {
      setNewsletterStatus("error");
      return;
    }

    if (!supabaseUrl || !supabaseKey) {
      setNewsletterStatus("error");
      return;
    }

    setNewsletterStatus("loading");

    try {
      const response = await fetch(
        `${supabaseUrl}/rest/v1/newsletter_subscribers`,
        {
          method: "POST",
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
            "Content-Type": "application/json",
            Prefer: "return=minimal",
          },
          body: JSON.stringify({
            email,
            consent: true,
            status: "pending",
            source: "homepage",
          }),
        },
      );

      if (response.ok) {
        setNewsletterStatus("success");
        setNewsletterEmail("");
        setNewsletterConsent(false);
        return;
      }

      const responseBody = await response.text();

      if (
        response.status === 409 ||
        responseBody.includes("23505") ||
        responseBody.toLowerCase().includes("duplicate")
      ) {
        setNewsletterStatus("duplicate");
        return;
      }

      setNewsletterStatus("error");
    } catch {
      setNewsletterStatus("error");
    }
  }

  return (
    <main
      dir={language === "ar" ? "rtl" : "ltr"}
      lang={language}
      className="min-h-screen overflow-hidden bg-white text-slate-900"
    >
      <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8">
          <Link href="/" className="flex shrink-0 items-center">
            <Image
              src="/images/ctgc-logo.png.png"
              alt="CTGC — Club Tunisien du Génie Civil"
              width={180}
              height={100}
              priority
              className="h-[62px] w-auto object-contain"
            />
          </Link>

          <nav className="hidden items-center gap-3 text-xs font-semibold text-slate-600 lg:flex xl:gap-4 xl:text-sm">
            <Link href="/about" className="whitespace-nowrap transition hover:text-[#D6AD55]">
              {content.aboutFooter}
            </Link>
            <Link href="/departments" className="whitespace-nowrap transition hover:text-[#D6AD55]">
              {content.nav[1]}
            </Link>
            <Link href="/events" className="whitespace-nowrap transition hover:text-[#D6AD55]">
              {content.nav[2]}
            </Link>
            <Link href="/media" className="whitespace-nowrap transition hover:text-[#D6AD55]">
              {extra.mediaLink}
            </Link>
            <Link href="/academy" className="whitespace-nowrap transition hover:text-[#D6AD55]">
              {extra.academyLink}
            </Link>
            <Link href="/career" className="whitespace-nowrap transition hover:text-[#D6AD55]">
              {extra.careerButton}
            </Link>
            <Link href="/membership" className="whitespace-nowrap transition hover:text-[#D6AD55]">
              {content.member}
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden xl:block">
              <LanguageSwitcher />
            </div>
            <div className="hidden sm:block">{authButton}</div>
            <Link
              href="/membership"
              className="hidden items-center rounded-lg bg-[#102849] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#193b64] sm:inline-flex"
            >
              {content.involved}
              <ArrowRight className="ms-2" size={16} />
            </Link>
          </div>
        </div>
        <MobileNavigation />
      </header>

      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-[#102849]">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_25%,rgba(214,173,85,0.20),transparent_45%)]" />
        <div className="absolute -right-32 top-10 -z-10 h-96 w-96 rounded-full border border-[#D6AD55]/20" />
        <div className="absolute -right-20 top-20 -z-10 h-72 w-72 rounded-full border border-white/10" />

        <div className="mx-auto grid max-w-7xl items-center gap-16 px-5 py-24 lg:grid-cols-2 lg:px-8 lg:py-32">
          <div>
            <div className="mb-8 inline-flex items-center gap-3 rounded-full border border-[#D6AD55]/30 bg-[#D6AD55]/10 px-4 py-2 text-xs font-bold tracking-wider text-[#E8CB8A]">
              <span className="h-2 w-2 rounded-full bg-[#D6AD55]" />
              {content.independent}
            </div>

            <h1 className="max-w-2xl text-5xl font-bold leading-[1.12] tracking-tight text-white sm:text-6xl lg:text-7xl">
              {content.hero1}
              <span className="block text-[#D6AD55]">{content.hero2}</span>
              {content.hero3}
            </h1>

            <p className="mt-8 max-w-xl text-lg leading-8 text-slate-300">
              {content.intro}
            </p>

            <div className="mt-10 flex flex-wrap gap-4">
              <Link
                href="#about"
                className="inline-flex items-center rounded-lg bg-[#D6AD55] px-6 py-4 text-sm font-bold text-[#102849] transition hover:bg-[#E8CB8A]"
              >
                {content.discover}
                <ArrowRight className="ms-3" size={17} />
              </Link>
              <Link
                href="/membership"
                className="inline-flex items-center rounded-lg border border-white/30 px-6 py-4 text-sm font-semibold text-white transition hover:border-[#D6AD55] hover:bg-white/10"
              >
                {content.member}
              </Link>
            </div>

            <div className="mt-14 flex items-center gap-3 text-sm text-slate-400">
              <CheckCircle2 size={17} className="text-[#D6AD55]" />
              {content.independentNote}
            </div>
          </div>

          <div className="relative hidden lg:block">
            <div className="relative flex aspect-[5/4] items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#254b73] via-[#19395d] to-[#0c1c32] p-10 shadow-2xl">
              <div className="absolute inset-0 opacity-20">
                <div className="absolute left-1/2 top-0 h-full w-px bg-white/30" />
                <div className="absolute left-0 top-1/2 h-px w-full bg-white/30" />
                <div className="absolute inset-8 border border-white/20" />
              </div>
              <div className="relative flex flex-col items-center text-center">
                <div className="rounded-3xl border border-[#D6AD55]/30 bg-white p-5 shadow-2xl">
                  <Image
                    src="/images/ctgc-logo.png.png"
                    alt="CTGC official emblem"
                    width={300}
                    height={220}
                    className="h-48 w-auto object-contain"
                  />
                </div>
                <p className="mt-8 text-xs font-bold tracking-[0.3em] text-[#E8CB8A]">
                  {content.brand}
                </p>
                <h2 className="mt-4 text-3xl font-bold text-white">
                  {content.brandTitle}
                </h2>
              </div>
            </div>
            <div className="absolute -bottom-6 -left-8 rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-[#102849] p-3 text-[#D6AD55]">
                  <Network size={25} />
                </div>
                <div>
                  <p className="font-bold text-slate-900">{content.community}</p>
                  <p className="text-xs text-slate-500">{content.possibilities}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* VALUE STRIP */}
      <section className="border-b border-slate-200 bg-[#F8F7F4]">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:grid-cols-3 lg:px-8">
          {[
            [Target, content.vision, content.visionText],
            [Users, content.connected, content.connectedText],
            [Lightbulb, content.innovation, content.innovationText],
          ].map(([Icon, title, subtitle], index) => {
            const ItemIcon = Icon as typeof Target;
            return (
              <div key={index} className="flex items-center gap-4">
                <ItemIcon className="text-[#B58A35]" size={27} />
                <div>
                  <p className="font-bold text-[#102849]">{title as string}</p>
                  <p className="text-sm text-slate-500">{subtitle as string}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="scroll-mt-24 py-24 lg:py-32">
        <div className="mx-auto grid max-w-7xl gap-14 px-5 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-xs font-bold tracking-[0.25em] text-[#B58A35]">
              {content.who}
            </p>
            <h2 className="mt-5 max-w-xl text-4xl font-bold leading-tight tracking-tight text-[#102849] sm:text-5xl">
              {content.aboutTitle}
            </h2>
            <div className="mt-7 h-1 w-20 rounded-full bg-[#D6AD55]" />
          </div>
          <div className="flex flex-col justify-center">
            <p className="text-lg leading-8 text-slate-600">{content.about1}</p>
            <p className="mt-5 leading-8 text-slate-600">{content.about2}</p>
            <Link
              href="/about"
              className="mt-8 inline-flex items-center font-bold text-[#102849] transition hover:text-[#B58A35]"
            >
              {content.explore}
              <ArrowUpRight className="ms-2" size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* IMPACT STATISTICS */}
      <section className="bg-[#102849] py-20 text-white">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-[0.25em] text-[#E8CB8A]">
              {extra.stats}
            </p>
            <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
              {extra.statsTitle}
            </h2>
            <p className="mt-4 leading-7 text-slate-300">{extra.statsIntro}</p>
          </div>
          <div className="mt-14 grid gap-6 sm:grid-cols-3">
            {[
              ["06", extra.statDepartments, Building2],
              ["03", extra.statLanguages, Globe2],
              ["01", extra.statOrganization, Target],
            ].map(([number, label, Icon], index) => {
              const StatIcon = Icon as typeof Building2;
              return (
                <div
                  key={index}
                  className="rounded-xl border border-white/10 bg-white/5 p-8 text-center"
                >
                  <StatIcon className="mx-auto text-[#D6AD55]" size={30} />
                  <p className="mt-5 text-5xl font-bold text-[#D6AD55]">
                    {number as string}
                  </p>
                  <p className="mt-3 text-sm text-slate-300">{label as string}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* DEPARTMENTS */}
      <section
        id="departments"
        className="scroll-mt-24 bg-[#F8F7F4] py-24 lg:py-32"
      >
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold tracking-[0.25em] text-[#B58A35]">
                {content.organization}
              </p>
              <h2 className="mt-4 text-4xl font-bold tracking-tight text-[#102849] sm:text-5xl">
                {content.departmentsTitle}
              </h2>
              <div className="mt-6 h-1 w-20 rounded-full bg-[#D6AD55]" />
            </div>
            <p className="max-w-md leading-7 text-slate-500">
              {content.departmentsIntro}
            </p>
          </div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {content.departments.map(([title, description], index) => {
              const Icon = departmentIcons[index];
              return (
                <article
                  key={index}
                  className="group rounded-xl border border-slate-200 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-[#D6AD55]/60 hover:shadow-xl"
                >
                  <div className="flex items-center justify-between">
                    <div className="rounded-lg bg-[#F8F3E8] p-3 text-[#A77D2E] transition group-hover:bg-[#102849] group-hover:text-[#D6AD55]">
                      <Icon size={25} />
                    </div>
                    <span className="text-sm font-bold text-slate-300">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="mt-8 text-xl font-bold text-[#102849]">
                    {title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-slate-500">
                    {description}
                  </p>
                  <div className="mt-7 h-px w-full bg-slate-100" />
                  <span className="mt-5 inline-flex items-center text-xs font-bold tracking-wider text-[#A77D2E]">
                    {content.departmentLabel}
                    <ArrowUpRight className="ms-2" size={15} />
                  </span>
                </article>
              );
            })}
          </div>
          <div className="mt-9 text-center">
            <Link
              href="/departments"
              className="inline-flex items-center font-bold text-[#102849] transition hover:text-[#B58A35]"
            >
              {content.explore}
              <ArrowRight className="ms-2" size={17} />
            </Link>
          </div>
        </div>
      </section>

      {/* LEADERSHIP AND ORGANIZATION */}
      <section className="py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold tracking-[0.25em] text-[#B58A35]">
              {extra.leadershipLabel}
            </p>
            <h2 className="mt-4 text-4xl font-bold text-[#102849]">
              {extra.leadershipTitle}
            </h2>
            <p className="mt-5 leading-7 text-slate-500">
              {extra.leadershipIntro}
            </p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {content.departments.map(([title], index) => {
              const Icon = departmentIcons[index];
              return (
                <div
                  key={index}
                  className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-6"
                >
                  <div className="rounded-lg bg-[#F8F3E8] p-3 text-[#A77D2E]">
                    <Icon size={24} />
                  </div>
                  <div>
                    <p className="font-bold text-[#102849]">{title}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {content.departmentLabel}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mx-auto mt-8 max-w-2xl text-center text-sm leading-7 text-slate-500">
            {extra.leadershipNote}
          </p>
        </div>
      </section>

      {/* ACTIVITIES */}
      <section
        id="activities"
        className="scroll-mt-24 bg-[#F8F7F4] py-24 lg:py-32"
      >
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.25em] text-[#B58A35]">
              {content.what}
            </p>
            <h2 className="mt-4 text-4xl font-bold tracking-tight text-[#102849] sm:text-5xl">
              {content.activitiesTitle}
            </h2>
            <div className="mt-6 h-1 w-20 rounded-full bg-[#D6AD55]" />
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {content.activities.map(([title, description, tag], index) => {
              const Icon = activityIcons[index];
              return (
                <article
                  key={index}
                  className="rounded-xl border border-slate-200 bg-white p-8 transition hover:-translate-y-1 hover:border-[#D6AD55]/60 hover:shadow-lg"
                >
                  <div className="flex items-center justify-between">
                    <Icon size={32} className="text-[#B58A35]" />
                    <span className="text-[10px] font-bold tracking-[0.2em] text-slate-400">
                      {tag}
                    </span>
                  </div>
                  <h3 className="mt-8 text-xl font-bold text-[#102849]">
                    {title}
                  </h3>
                  <p className="mt-4 text-sm leading-7 text-slate-500">
                    {description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* UPCOMING EVENTS */}
      <section className="py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold tracking-[0.25em] text-[#B58A35]">
              {extra.eventsLabel}
            </p>
            <h2 className="mt-4 text-4xl font-bold text-[#102849]">
              {extra.eventsTitle}
            </h2>
            <p className="mx-auto mt-5 max-w-2xl leading-7 text-slate-500">
              {extra.eventsIntro}
            </p>
          </div>
          <div className="mx-auto mt-12 max-w-3xl rounded-2xl border border-dashed border-slate-300 bg-[#F8F7F4] px-8 py-12 text-center">
            <CalendarDays className="mx-auto text-[#B58A35]" size={42} />
            <p className="mt-5 text-lg font-bold text-[#102849]">
              {extra.emptyEvents}
            </p>
            <p className="mt-3 text-sm text-slate-500">
              {extra.noFakeEvents}
            </p>
            <Link
              href="/events"
              className="mt-6 inline-flex items-center font-bold text-[#A77D2E] hover:text-[#102849]"
            >
              {content.nav[2]}
              <ArrowUpRight className="ms-2" size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* MEMBERSHIP BENEFITS */}
      <section className="bg-[#F8F7F4] py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold tracking-[0.25em] text-[#B58A35]">
              {extra.benefitsLabel}
            </p>
            <h2 className="mt-4 text-4xl font-bold text-[#102849]">
              {extra.benefitsTitle}
            </h2>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {extra.benefits.map(([title, description], index) => {
              const Icon = benefitIcons[index];
              return (
                <article
                  key={index}
                  className="rounded-xl border border-slate-200 bg-white p-7"
                >
                  <div className="inline-flex rounded-lg bg-[#F8F3E8] p-3 text-[#A77D2E]">
                    <Icon size={25} />
                  </div>
                  <h3 className="mt-6 text-lg font-bold text-[#102849]">
                    {title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-slate-500">
                    {description}
                  </p>
                </article>
              );
            })}
          </div>
          <div className="mt-10 text-center">
            <Link
              href="/membership"
              className="inline-flex items-center rounded-lg bg-[#102849] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#193b64]"
            >
              {content.member}
              <ArrowRight className="ms-2" size={17} />
            </Link>
          </div>
        </div>
      </section>

      {/* PARTNERS AND SPONSORS */}
      <section className="py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold tracking-[0.25em] text-[#B58A35]">
              {extra.partnersLabel}
            </p>
            <h2 className="mt-4 text-4xl font-bold text-[#102849]">
              {extra.partnersTitle}
            </h2>
            <p className="mt-5 leading-7 text-slate-500">
              {extra.partnersIntro}
            </p>
          </div>
          <div className="mt-12 rounded-2xl border border-dashed border-slate-300 bg-[#F8F7F4] px-8 py-12 text-center">
            <Handshake className="mx-auto text-[#B58A35]" size={44} />
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-slate-500">
              {extra.partnerEmpty}
            </p>
            <Link
              href="/partners"
              className="mt-7 inline-flex items-center rounded-lg bg-[#102849] px-6 py-3 font-bold text-white transition hover:bg-[#193b64]"
            >
              {extra.partnerButton}
              <ArrowRight className="ms-2" size={17} />
            </Link>
          </div>
        </div>
      </section>

      {/* PHOTO AND VIDEO GALLERY */}
      <section className="bg-[#F8F7F4] py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold tracking-[0.25em] text-[#B58A35]">
              {extra.galleryLabel}
            </p>
            <h2 className="mt-4 text-4xl font-bold text-[#102849]">
              {extra.galleryTitle}
            </h2>
            <p className="mt-5 leading-7 text-slate-500">
              {extra.galleryIntro}
            </p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-8">
              <div className="flex items-center gap-3">
                <Camera className="text-[#B58A35]" size={25} />
                <h3 className="font-bold text-[#102849]">
                  {extra.galleryPhotos}
                </h3>
              </div>
              <div className="mt-6 flex min-h-48 flex-col items-center justify-center rounded-xl bg-[#F8F7F4] p-6 text-center">
                <ImageIcon className="text-slate-300" size={42} />
                <p className="mt-4 text-sm text-slate-500">
                  {extra.galleryEmpty}
                </p>
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-8">
              <div className="flex items-center gap-3">
                <Video className="text-[#B58A35]" size={25} />
                <h3 className="font-bold text-[#102849]">
                  {extra.galleryVideos}
                </h3>
              </div>
              <div className="mt-6 flex min-h-48 flex-col items-center justify-center rounded-xl bg-[#F8F7F4] p-6 text-center">
                <Video className="text-slate-300" size={42} />
                <p className="mt-4 text-sm text-slate-500">
                  {extra.galleryEmpty}
                </p>
              </div>
            </div>
          </div>
          <div className="mt-8 text-center">
            <Link
              href="/media"
              className="inline-flex items-center font-bold text-[#102849] transition hover:text-[#B58A35]"
            >
              {extra.mediaLink}
              <ArrowRight className="ms-2" size={17} />
            </Link>
          </div>
        </div>
      </section>

      {/* CAREER OPPORTUNITIES */}
      <section className="py-24 lg:py-28">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-xs font-bold tracking-[0.25em] text-[#B58A35]">
              {extra.careerLabel}
            </p>
            <h2 className="mt-4 text-4xl font-bold leading-tight text-[#102849]">
              {extra.careerTitle}
            </h2>
            <p className="mt-6 max-w-xl leading-8 text-slate-500">
              {extra.careerIntro}
            </p>
            <Link
              href="/career"
              className="mt-8 inline-flex items-center rounded-lg bg-[#102849] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#193b64]"
            >
              {extra.careerButton}
              <ArrowRight className="ms-2" size={17} />
            </Link>
          </div>
          <div className="rounded-2xl bg-[#F8F7F4] p-10">
            <div className="rounded-xl bg-white p-7 shadow-sm">
              <BriefcaseBusiness className="text-[#B58A35]" size={34} />
              <h3 className="mt-5 text-xl font-bold text-[#102849]">
                {content.recruitment}
              </h3>
              <p className="mt-3 text-sm leading-7 text-slate-500">
                {extra.careerIntro}
              </p>
              <Link
                href="/recruitment"
                className="mt-5 inline-flex items-center text-sm font-bold text-[#A77D2E]"
              >
                {content.recruitment}
                <ChevronRight className="ms-1" size={17} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* JOIN CTA */}
      <section id="join" className="scroll-mt-24 px-5 pb-24 lg:px-8 lg:pb-32">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-2xl bg-[#102849] px-8 py-16 text-center sm:px-16 lg:py-24">
          <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full border border-[#D6AD55]/20" />
          <div className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full border border-[#D6AD55]/20" />
          <div className="relative">
            <p className="text-xs font-bold tracking-[0.25em] text-[#E8CB8A]">
              {content.joinLabel}
            </p>
            <h2 className="mx-auto mt-6 max-w-3xl text-4xl font-bold leading-tight text-white sm:text-5xl">
              {content.joinTitle}
            </h2>
            <p className="mx-auto mt-6 max-w-2xl leading-7 text-slate-300">
              {content.joinText}
            </p>
            <Link
              href="/recruitment"
              className="mt-10 inline-flex items-center rounded-lg bg-[#D6AD55] px-7 py-4 text-sm font-bold text-[#102849] transition hover:bg-[#E8CB8A]"
            >
              {content.recruitment}
              <ArrowRight className="ms-3" size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="bg-[#F8F7F4] px-5 py-24 lg:px-8">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-2xl bg-[#102849] p-8 text-white shadow-xl sm:p-12">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-xs font-bold tracking-[0.25em] text-[#E8CB8A]">
                {extra.newsletterLabel}
              </p>
              <h2 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">
                {extra.newsletterTitle}
              </h2>
              <p className="mt-5 leading-7 text-slate-300">
                {extra.newsletterIntro}
              </p>
            </div>
            <form onSubmit={handleNewsletterSubmit} className="space-y-4">
              <label
                htmlFor="newsletter-email"
                className="block text-sm font-semibold text-white"
              >
                {extra.emailLabel}
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  value={newsletterEmail}
                  onChange={(event) => {
                    setNewsletterEmail(event.target.value);
                    if (newsletterStatus !== "idle") {
                      setNewsletterStatus("idle");
                    }
                  }}
                  placeholder={extra.emailPlaceholder}
                  className="min-w-0 flex-1 rounded-lg border border-white/20 bg-white px-4 py-3 text-sm text-[#102849] outline-none transition placeholder:text-slate-400 focus:border-[#D6AD55] focus:ring-2 focus:ring-[#D6AD55]/30"
                />
                <button
                  type="submit"
                  disabled={newsletterStatus === "loading"}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D6AD55] px-6 py-3 text-sm font-bold text-[#102849] transition hover:bg-[#E8CB8A] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {newsletterStatus === "loading"
                    ? extra.subscribing
                    : extra.subscribe}
                  <Send size={16} />
                </button>
              </div>

              <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-slate-300">
                <input
                  type="checkbox"
                  checked={newsletterConsent}
                  onChange={(event) =>
                    setNewsletterConsent(event.target.checked)
                  }
                  className="mt-1 h-4 w-4 accent-[#D6AD55]"
                />
                <span>{extra.consent}</span>
              </label>

              {newsletterStatus === "success" && (
                <p
                  role="status"
                  className="rounded-lg bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200"
                >
                  {extra.newsletterSuccess}
                </p>
              )}
              {newsletterStatus === "duplicate" && (
                <p
                  role="status"
                  className="rounded-lg bg-amber-500/15 px-4 py-3 text-sm text-amber-200"
                >
                  {extra.newsletterDuplicate}
                </p>
              )}
              {newsletterStatus === "error" && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-500/15 px-4 py-3 text-sm text-red-200"
                >
                  {extra.newsletterRequired} {extra.newsletterError}
                </p>
              )}
              <p className="text-xs leading-5 text-slate-400">
                {extra.newsletterPrivacy}
              </p>
            </form>
          </div>
        </div>
      </section>

      {/* PROFESSIONAL FOOTER */}
      <footer className="bg-[#0B1C32] text-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
          <div className="sm:col-span-2">
            <Link href="/" className="inline-flex rounded-xl bg-white p-3">
              <Image
                src="/images/ctgc-logo.png.png"
                alt="CTGC official logo"
                width={170}
                height={100}
                className="h-16 w-auto object-contain"
              />
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-7 text-slate-400">
              {content.footerText}
            </p>
            <div className="mt-6 flex items-start gap-3 text-sm text-slate-400">
              <Mail className="mt-0.5 shrink-0 text-[#D6AD55]" size={17} />
              <a
                href="mailto:clubtunisiengeniecivil@gmail.com"
                className="transition hover:text-[#D6AD55]"
              >
                clubtunisiengeniecivil@gmail.com
              </a>
            </div>
            <div className="mt-3 flex items-center gap-3 text-sm text-slate-400">
              <Building className="text-[#D6AD55]" size={17} />
              {extra.addressLabel}
            </div>
          </div>

          <div>
            <h3 className="font-bold text-[#E8CB8A]">{extra.quickLinks}</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-slate-400">
              <Link href="/about" className="hover:text-[#D6AD55]">
                {content.aboutFooter}
              </Link>
              <Link href="/departments" className="hover:text-[#D6AD55]">
                {content.nav[1]}
              </Link>
              <Link href="/events" className="hover:text-[#D6AD55]">
                {content.nav[2]}
              </Link>
              <Link href="/media" className="hover:text-[#D6AD55]">
                {extra.mediaLink}
              </Link>
              <Link href="/academy" className="hover:text-[#D6AD55]">
                {extra.academyLink}
              </Link>
              <Link href="/career" className="hover:text-[#D6AD55]">
                {extra.careerButton}
              </Link>
              <Link href="/membership" className="hover:text-[#D6AD55]">
                {content.member}
              </Link>
              <Link href="/partners" className="hover:text-[#D6AD55]">
                {extra.partnersLink}
              </Link>
              <Link href="/recruitment" className="hover:text-[#D6AD55]">
                {content.recruitmentFooter}
              </Link>
            </div>
          </div>

          <div>
            <h3 className="font-bold text-[#E8CB8A]">{extra.legal}</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-slate-400">
              <Link href="/contact" className="hover:text-[#D6AD55]">
                {content.contact}
              </Link>
              <Link href="/auth/login" className="hover:text-[#D6AD55]">
                {content.login}
              </Link>
              <a
                href="mailto:clubtunisiengeniecivil@gmail.com?subject=CTGC%20Partnership"
                className="hover:text-[#D6AD55]"
              >
                {extra.partnerContact}
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-5 py-6 text-xs text-slate-500 sm:flex-row lg:px-8">
            <p>© 2026 CTGC. {content.copyright}</p>
            <p className="text-[#D6AD55]">{content.slogan}</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
