import type { Language } from '../types/studio';

const DICTIONARY = {
  en: {
    // Nav
    navHome: 'Home',
    navAbout: 'About',
    navGallery: 'Gallery',
    navPackages: 'Packages',
    navBookCta: 'Book Session',
    navBackPublic: 'Back to Home',

    // Hero
    heroKicker: 'Yaoundé, Cameroon · Photo · Video · Web & Design',
    heroTitle: 'We shoot it. We edit it. We design it. We build it.',
    heroLead:
      'JT Studios is a two-person creative team led by Jacquino and Kisito. From studio photo shoots and edited cinema films to banners, client portfolios, and websites, everything stays cohesive under one roof.',
    heroPrimaryCta: 'Book a Session',
    heroSecondaryCta: 'About Us & Roles',

    // Proof strip
    stripPhotoLabel: 'Photography',
    stripPhotoValue: 'Shoots & Retouching',
    stripVideoLabel: 'Video Production',
    stripVideoValue: 'Filming & Editing',
    stripDesignLabel: 'Brand & Print',
    stripDesignValue: 'Banners, Flyers & Logos',
    stripWebLabel: 'Web Engineering',
    stripWebValue: 'Websites & Portfolios',

    // Services
    servicesTitle: 'What We Do',
    servicesIntro: 'Five creative disciplines split clearly between our two studio leads.',
    svcPhotoTitle: 'Photo Shoots & Editing',
    svcPhotoDesc: 'Studio portraits, outdoor sessions, and full event photography edited by Jacquino.',
    svcVideoTitle: 'Video Shooting & Editing',
    svcVideoDesc: 'Event coverage, cinema highlights, and social reels filmed and cut by Jacquino.',
    svcLogoTitle: 'Logos & Brand Identity',
    svcLogoDesc: 'Distinctive brand marks and visual systems designed by Kisito.',
    svcFlyerTitle: 'Banners & Flyers',
    svcFlyerDesc: 'High-impact event posters, promotional banners, and social graphics by Kisito.',
    svcWebTitle: 'Websites & Portfolios',
    svcWebDesc: 'Custom websites and client portfolio sites engineered from scratch by Kisito.',
    allServicesTitle: 'All Our Services',
    allServicesIntro:
      'Capture, create, edit, inspire — browse our complete catalog of photography, videography, editing, design, and digital services.',
    allServicesFlyerBtn: 'View Services Flyer',
    allServicesPhotoTitle: 'Photography Services',
    allServicesVideoTitle: 'Videography Services',
    allServicesEditingTitle: 'Editing Services',
    allServicesSpecialtyTitle: 'Aerial, Print, Design & Content Creation',
    flyerCardTitle: 'Official Services Flyer',
    flyerCardDesc:
      'Tap to zoom in and view the complete JT Studio services flyer, studio address in Petit Génie Damas, and WhatsApp lines.',
    flyerCardViewBtn: 'View Full Flyer',
    flyerCardBookBtn: 'Book Now',
    teamKicker: 'STUDIO TEAM OVERVIEW',
    teamTitle: 'Two Specialists. One Studio.',
    teamAboutLink: 'See full breakdown on the About page',
    teamPhotoVideoBadge: 'Photo & Video',
    teamWebDesignBadge: 'Web & Design',

    // Testimonials
    testimonialsKicker: 'CLIENT STORIES · YAOUNDÉ',
    testimonialsTitle: 'Trusted by Couples, Creators & Brands',
    testimonialsIntro:
      'Real sessions, weddings, and digital launches delivered by Jacquino and Kisito across Yaoundé.',

    // About Page
    aboutKicker: 'YAOUNDÉ · CREATIVE STUDIO',
    aboutResponsibilities: 'Responsibilities',
    aboutTitle: 'About JT Studios',
    aboutIntro:
      'JT Studios brings photography, video production, graphic design, and web development together in one studio team in Yaoundé, Cameroon.',
    aboutWhoTitle: 'Who Takes Care of Which Thing',
    aboutWhoSub:
      'Every project has a dedicated specialist responsible from start to finish.',
    jackName: 'Jacquino',
    jackRole: 'Photography, Photo Editing & Video Editing',
    jackBio:
      'Jacquino handles everything behind the camera and in the editing suite—studio portraits, outdoor shoots, birthday and event coverage, color grading, and final video edits.',
    ghostName: 'Kisito',
    ghostRole: 'Website Development, Client Portfolios & Banners',
    ghostBio:
      'Kisito handles all digital design and development—building custom websites, creating portfolios for clients, and designing banners, flyers, and brand logos.',
    aboutWhyTitle: 'Why One Studio Team',
    aboutWhyText:
      'Instead of hiring separate freelancers who never talk to each other, Jacquino shoots and edits your visuals while Kisito builds your banners, flyers, and website around those exact assets.',

    // Gallery Page
    galleryTitle: 'Studio Gallery',
    galleryIntro:
      'Browse our curated work across Photography, Photoshop composites, Brand Logos, Client Portfolios, Flyers, and Websites.',
    filterAll: 'All Work',
    filterPhotoshop: 'Photoshop',
    filterPhoto: 'Photos',
    filterVideo: 'Videos',
    filterWebsite: 'Website',
    filterDesign: 'Designs',
    filterPortfolio: 'Portfolios',
    filterBanner: 'Flyers',
    filterOther: 'Other',
    searchPlaceholder: 'Search by client, title, or project...',
    emptyGalleryTitle: 'Studio showcase is being updated',
    emptyGallerySub:
      'New edited photos, videos, websites, designs, and banners will appear here shortly. Reach out if you want to start your own project.',
    emptyGalleryBtn: 'Book a Session',

    // FAQ
    faqTitle: 'Frequently Asked Questions',
    faqIntro:
      'Clear timelines, deposits, and creative workflow before we start shooting or designing.',
    faq1Q: 'How do I start a project or session?',
    faq1A:
      'Pick a package on the Packages page or send us a message on WhatsApp. We confirm availability and next steps the same day.',
    faq2Q: 'How long does editing and delivery take?',
    faq2A:
      'Edited photos and highlight videos are delivered within 7–14 calendar days depending on the package scope.',
    faq3Q: 'Can I request changes on edits or designs?',
    faq3A:
      'Yes. We include review rounds for photo retouching, video pacing, banners, logos, and website layouts.',
    faq4Q: 'How is a booking date confirmed?',
    faq4A:
      'Submitting a request starts the reservation. Birthday, wedding, and event bookings are confirmed on our calendar with a 50% deposit.',
    faq5Q: 'Can Jacquino and Kisito handle a full launch together?',
    faq5A:
      'Yes. Jacquino can shoot and edit your photos and promo video while Kisito designs your banners, logo, and website.',

    // Contact & Directions
    contactTitle: "Let's Work Together",
    contactIntro: 'Tell us what you are planning and we will respond quickly on WhatsApp.',
    contactName: 'Your name',
    contactNeed: 'What do you need?',
    contactMessage: 'Project details',
    contactMessagePlaceholder: 'Tell us about your shoot, event, banner, or website...',
    contactSend: 'Send on WhatsApp',
    contactOpenWhatsapp: 'Open WhatsApp Message',
    contactWhatsappLabel: 'WhatsApp & Calls',
    contactEmailLabel: 'Email',
    contactLocationTitle: 'Location & Directions',
    contactHoursTitle: 'Working Hours',
    contactLocation: 'Petit Génie Damas, Yaoundé, Cameroon',
    contactHours: 'Mon – Sat, 8:00 AM – 6:00 PM',
    openDirectionsBtn: 'Open Directions in Google Maps',

    // Booking
    bookingBack: '← Back to Home',
    bookingTitle: 'Packages & Session Booking',
    bookingIntro:
      'Compare our packages in FCFA, check available dates, and send your reservation directly.',
    bookingFormTitle: 'Reserve Your Date',
    bookingSubmit: 'Book Session',
    bookingDepositNote: 'Marriage and birthday bookings require a 50% deposit to secure your date.',
    bookingSavedTitle: 'Booking Request Sent!',
    bookingSavedSub:
      'JT Studios has received your request. You will be notified right here and on WhatsApp as soon as your session is confirmed.',
  },
  fr: {
    navHome: 'Accueil',
    navAbout: 'À propos',
    navGallery: 'Galerie',
    navPackages: 'Tarifs',
    navBookCta: 'Réserver',
    navBackPublic: 'Retour à l’accueil',

    heroKicker: 'Yaoundé, Cameroun · Photo · Vidéo · Web & Design',
    heroTitle: 'Nous tournons. Nous montons. Nous concevons. Nous construisons.',
    heroLead:
      'JT Studios est une équipe créative de deux spécialistes, Jacquino et Kisito. Des séances photo et montages vidéo jusqu’aux bannières, portfolios clients et sites web, tout reste cohérent.',
    heroPrimaryCta: 'Réserver une séance',
    heroSecondaryCta: 'À propos & Rôles',

    stripPhotoLabel: 'Photographie',
    stripPhotoValue: 'Séances & Retouche',
    stripVideoLabel: 'Production Vidéo',
    stripVideoValue: 'Tournage & Montage',
    stripDesignLabel: 'Identité & Print',
    stripDesignValue: 'Bannières, Flyers & Logos',
    stripWebLabel: 'Développement Web',
    stripWebValue: 'Sites & Portfolios',

    servicesTitle: 'Nos Services',
    servicesIntro: 'Cinq disciplines créatives réparties clairement entre nos deux responsables.',
    svcPhotoTitle: 'Séances Photo & Retouche',
    svcPhotoDesc: 'Portraits en studio, séances en extérieur et événements retouchés par Jacquino.',
    svcVideoTitle: 'Tournage & Montage Vidéo',
    svcVideoDesc: 'Couverture d’événements, films résumés et reels montés par Jacquino.',
    svcLogoTitle: 'Logos & Identité',
    svcLogoDesc: 'Des identités visuelles distinctives créées par Kisito.',
    svcFlyerTitle: 'Bannières & Flyers',
    svcFlyerDesc: 'Affiches, bannières promotionnelles et visuels conçus par Kisito.',
    svcWebTitle: 'Sites Web & Portfolios',
    svcWebDesc: 'Sites web sur mesure et portfolios clients développés par Kisito.',
    allServicesTitle: 'Tous Nos Services',
    allServicesIntro:
      'Capturer, créer, monter, inspirer — découvrez l’ensemble de nos prestations en photo, vidéo, montage, design et web.',
    allServicesFlyerBtn: 'Voir le Flyer des Services',
    allServicesPhotoTitle: 'Services de Photographie',
    allServicesVideoTitle: 'Services de Vidéographie',
    allServicesEditingTitle: 'Services de Retouche & Montage',
    allServicesSpecialtyTitle: 'Drone, Impression, Design & Contenu Social',
    flyerCardTitle: 'Flyer Officiel des Services',
    flyerCardDesc:
      'Appuyez pour agrandir le flyer complet JT Studio, l’adresse du studio à Petit Génie Damas et nos lignes WhatsApp.',
    flyerCardViewBtn: 'Voir le Flyer Complet',
    flyerCardBookBtn: 'Réserver',
    teamKicker: 'ÉQUIPE DU STUDIO',
    teamTitle: 'Deux Spécialistes. Un Seul Studio.',
    teamAboutLink: 'Voir le détail complet sur la page À propos',
    teamPhotoVideoBadge: 'Photo & Vidéo',
    teamWebDesignBadge: 'Web & Design',

    testimonialsKicker: 'AVIS CLIENTS · YAOUNDÉ',
    testimonialsTitle: 'Ils Nous Ont Fait Confiance',
    testimonialsIntro:
      'Séances photo, couvertures de mariage et identités numériques livrées par Jacquino et Kisito à Yaoundé.',

    aboutKicker: 'YAOUNDÉ · STUDIO CRÉATIF',
    aboutResponsibilities: 'Responsabilités',
    aboutTitle: 'À propos de JT Studios',
    aboutIntro:
      'JT Studios réunit photographie, production vidéo, design graphique et développement web au sein d’une même équipe à Yaoundé, Cameroun.',
    aboutWhoTitle: 'Qui s’occupe de quoi',
    aboutWhoSub: 'Chaque projet est pris en charge par le spécialiste dédié du début à la fin.',
    jackName: 'Jacquino',
    jackRole: 'Photographie, Retouche Photo & Montage Vidéo',
    jackBio:
      'Jacquino gère tout ce qui touche à la caméra et au montage : portraits en studio, séances en extérieur, couverture d’anniversaires et événements, étalonnage et montage vidéo final.',
    ghostName: 'Kisito',
    ghostRole: 'Développement Web, Portfolios Clients & Bannières',
    ghostBio:
      'Kisito gère tout le design numérique et le développement : création de sites web, réalisation de portfolios pour les clients, création de bannières, flyers et logos.',
    aboutWhyTitle: 'Pourquoi une seule équipe',
    aboutWhyText:
      'Au lieu de coordonner plusieurs prestataires, Jacquino capture et monte vos images pendant que Kisito conçoit vos bannières, flyers et votre site web autour de ces mêmes visuels.',

    galleryTitle: 'Galerie du Studio',
    galleryIntro:
      'Explorez nos réalisations classées par discipline : Photographie, Photoshop, Logos, Portfolios Clients, Flyers et Sites Web.',
    filterAll: 'Tout voir',
    filterPhotoshop: 'Photoshop',
    filterPhoto: 'Photos',
    filterVideo: 'Vidéos',
    filterWebsite: 'Sites Web',
    filterDesign: 'Designs',
    filterPortfolio: 'Portfolios',
    filterBanner: 'Flyers',
    filterOther: 'Autres',
    searchPlaceholder: 'Rechercher un client, titre ou projet...',
    emptyGalleryTitle: 'La vitrine du studio est en cours de mise à jour',
    emptyGallerySub:
      'Nos nouvelles photos, vidéos, sites web, designs et bannières seront bientôt publiés ici. Contactez-nous pour lancer votre projet.',
    emptyGalleryBtn: 'Réserver une séance',

    faqTitle: 'Questions Fréquentes',
    faqIntro:
      'Délais précis, acomptes et méthode de collaboration avant de démarrer votre projet.',
    faq1Q: 'Comment démarrer un projet ou une séance ?',
    faq1A:
      'Choisissez une formule sur la page Tarifs ou écrivez-nous sur WhatsApp. Nous confirmons la disponibilité le jour même.',
    faq2Q: 'Quel est le délai de livraison après montage ?',
    faq2A:
      'Les photos retouchées et vidéos montées sont livrées sous 7 à 14 jours calendaires selon la formule.',
    faq3Q: 'Puis-je demander des modifications ?',
    faq3A:
      'Oui. Des séries de révisions sont prévues pour la retouche photo, le montage vidéo, les bannières, les logos et les sites web.',
    faq4Q: 'Comment la date est-elle confirmée ?',
    faq4A:
      'L’envoi du formulaire initie la demande. Les mariages, événements et anniversaires sont bloqués après un acompte de 50 %.',
    faq5Q: 'Jacquino et Kisito peuvent-ils gérer un lancement complet ?',
    faq5A:
      'Oui. Jacquino réalise et monte vos photos et vidéos pendant que Kisito conçoit vos bannières, logo et site web.',

    contactTitle: 'Travaillons Ensemble',
    contactIntro: 'Présentez-nous votre projet et recevez une réponse rapide sur WhatsApp.',
    contactName: 'Votre nom',
    contactNeed: 'De quoi avez-vous besoin ?',
    contactMessage: 'Détails du projet',
    contactMessagePlaceholder: 'Décrivez votre séance, événement, bannière ou site web...',
    contactSend: 'Envoyer sur WhatsApp',
    contactOpenWhatsapp: 'Ouvrir le message WhatsApp',
    contactWhatsappLabel: 'WhatsApp & Appels',
    contactEmailLabel: 'E-mail',
    contactLocationTitle: 'Localisation & Itinéraire',
    contactHoursTitle: 'Horaires d’ouverture',
    contactLocation: 'Petit Génie Damas, Yaoundé, Cameroun',
    contactHours: 'Lun – Sam, 8h00 – 18h00',
    openDirectionsBtn: 'Ouvrir l’itinéraire Google Maps',

    bookingBack: '← Retour à l’accueil',
    bookingTitle: 'Formules & Réservation',
    bookingIntro:
      'Comparez nos tarifs en FCFA, vérifiez les dates disponibles et envoyez votre demande.',
    bookingFormTitle: 'Réserver votre date',
    bookingSubmit: 'Réserver la séance',
    bookingDepositNote: 'Un acompte de 50 % confirme les réservations de mariage et d’anniversaire.',
    bookingSavedTitle: 'Demande envoyée au studio !',
    bookingSavedSub:
      'JT Studios a bien reçu votre demande. Vous recevrez une confirmation ici et sur WhatsApp dès que votre séance est validée.',
  },
} as const;

export type TranslationKey = keyof typeof DICTIONARY.en;

export function t(lang: Language, key: TranslationKey): string {
  return DICTIONARY[lang][key] ?? DICTIONARY.en[key];
}

