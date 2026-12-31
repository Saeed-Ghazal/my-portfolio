// Phase 1 content. Supabase replaces this file in Phase 2.
// Project and skill details come from the owner's public GitHub READMEs.

export type Project = {
  id: string;
  title: string;
  description: string;
  githubUrl: string;
  image: string;
  imageAlt: string;
  /** CSS object-position that keeps the subject visible when cropped. */
  imagePosition?: string;
  /** Light on the card's edge under the pointer, taken from the photo. */
  glow?: string;
  /** Part of a square photo to put the tracking frame on: its center and
      width, in percent of the photo. */
  tracked?: { x: number; y: number; width: number };
  video?: { src: string; label: string };
  technologies: string[];
};

export type Certificate = {
  id: string;
  title: string;
  issuer: string;
  /** As written on the certificate; null when it carries no date. Kept on
      record; the page does not show it. */
  issuedAt: string | null;
  detail: string | null;
  /** Kept on record; the page does not link to it. */
  credentialUrl: string | null;
  /** 1600 pixels wide. */
  image: string;
  imageHeight: number;
};

export type SkillIcon =
  | "brain"
  | "network"
  | "vision"
  | "language"
  | "chart"
  | "robot"
  | "simulation";

/** An official logo, or a drawn icon for skills that have none. */
export type Skill = {
  name: string;
  /** Shown first and larger. */
  core?: boolean;
} & ({ logo: string } | { icon: SkillIcon });

export type SkillGroup = { label: string; skills: Skill[] };

export type SocialPlatform = "github" | "linkedin" | "youtube" | "instagram";

export type SocialLink = {
  platform: SocialPlatform;
  label: string;
  url: string;
};

export const profile = {
  displayName: { first: "Saeed", last: "Abdelwahab" },
  fullName: "Saeed Abdelwahab",
  title: "AI Engineer",
  shortIntro: "AI engineer building machines that see, decide and move.",
  /** Words of the short introduction that are set in color. */
  shortIntroAccents: ["see", "decide", "move"],
  statement:
    "I develop intelligent systems and 3D designs, combining creativity and technology to turn ideas into working projects.",
  statementAccents: ["intelligent systems", "3D designs", "working projects"],
  bio: "My projects run from computer vision to competition robots. They bring together the parts I enjoy most: the model, the control code, the electronics and the 3D design that holds it all.",
  portrait: "/images/saeed-portrait.webp",
};

export const projects: Project[] = [
  {
    id: "face-tracking-robot",
    title: "Face-Tracking Robot",
    description:
      "A webcam on a pan-tilt mount that finds a face, then turns to keep it centered in the frame.",
    githubUrl: "https://github.com/Saeed-Ghazal/Face-Tracking-Robot",
    image: "/images/projects/face-tracking-robot.webp",
    imageAlt:
      "Webcam on a black pan-tilt stand beside its solar-powered battery box",
    imagePosition: "30% 6%",
    glow: "#5aa2ff",
    tracked: { x: 36.7, y: 22, width: 23 },
    video: {
      src: "/videos/face-tracking-robot.mp4",
      label:
        "The face-tracking robot powered on at a desk, moving its camera head",
    },
    technologies: ["Python", "OpenCV", "Arduino UNO"],
  },
  {
    id: "smart-basin",
    title: "Smart Basin",
    description:
      "A connected planter that reads its environment, waters itself and answers to a phone app. Designed for IEEE Pitchinno 2025.",
    githubUrl: "https://github.com/Saeed-Ghazal/Smart-Basin",
    image: "/images/projects/smart-basin.webp",
    imageAlt:
      "White window planter full of flowers with a small solar panel underneath",
    glow: "#ffc93c",
    technologies: ["ESP32", "IoT", "Mobile app"],
  },
  {
    id: "farm-robot",
    title: "Farm Robot",
    description:
      "An agricultural scout that plants, waters and reports on field conditions, with live video and Bluetooth control.",
    githubUrl: "https://github.com/Saeed-Ghazal/Farm-Robot",
    image: "/images/projects/farm-robot.webp",
    imageAlt: "Render of a white four-wheeled robot driving through a field",
    glow: "#8fd14f",
    technologies: ["Arduino UNO", "C++", "Bluetooth"],
  },
  {
    id: "fire-fighting-robot",
    title: "Fire-Fighting Robot",
    description:
      "A mobile robot with a 6-DOF arm that puts out small fires and collects balls by suction. Designed for the Fire Fighting Robot Contest.",
    githubUrl: "https://github.com/Saeed-Ghazal/Fier-Fihting-Robot",
    image: "/images/projects/fire-fighting-robot.webp",
    imageAlt: "Wheeled robot with a tall flexible hose arm in front of flames",
    imagePosition: "50% 58%",
    glow: "#ff8a2a",
    technologies: ["ESP32", "C++", "6-DOF arm"],
  },
  {
    id: "line-following-robot",
    title: "Line-Following Robot",
    description:
      "An autonomous robot that reads a track with a reflectance sensor array and holds the line through curves and turns.",
    githubUrl: "https://github.com/Saeed-Ghazal/Line-Following-Robot",
    image: "/images/projects/line-following-robot.webp",
    imageAlt: "3D model of a slim two-wheeled robot with red wheels",
    glow: "#ff4b55",
    technologies: ["ESP32", "C++", "Sensor array"],
  },
  {
    id: "sumo-robot",
    title: "Sumo Robot",
    description:
      "An autonomous robot that locates its opponent and pushes it out of the ring. Designed for the National Sumo Robot Competition, HTUJO 2024.",
    githubUrl: "https://github.com/Saeed-Ghazal/Sumo-Robot",
    image: "/images/projects/sumo-robot.webp",
    imageAlt: "Black wedge-shaped sumo robot with orange wheels on a table",
    imagePosition: "50% 72%",
    glow: "#ff6a3d",
    technologies: ["Lidar", "IR sensors", "Motor control"],
  },
];

export const skillGroups: SkillGroup[] = [
  {
    label: "Code and libraries",
    skills: [
      { name: "Python", core: true, logo: "/images/skills/python.svg" },
      { name: "C++", core: true, logo: "/images/skills/cplusplus.svg" },
      { name: "C", logo: "/images/skills/c.svg" },
      { name: "Java", logo: "/images/skills/java.svg" },
      { name: "MATLAB", logo: "/images/skills/matlab.svg" },
      { name: "PyTorch", logo: "/images/skills/pytorch.svg" },
      { name: "TensorFlow", logo: "/images/skills/tensorflow.svg" },
      { name: "OpenCV", core: true, logo: "/images/skills/opencv.svg" },
      { name: "NumPy", logo: "/images/skills/numpy.svg" },
    ],
  },
  {
    label: "3D design",
    skills: [
      { name: "Fusion 360", logo: "/images/skills/fusion.svg" },
      { name: "Blender", logo: "/images/skills/blender.svg" },
      { name: "SolidWorks", logo: "/images/skills/solidworks.svg" },
    ],
  },
  {
    label: "Artificial intelligence",
    skills: [
      { name: "Machine learning", icon: "brain" },
      { name: "Deep learning", icon: "network" },
      { name: "Computer vision", core: true, icon: "vision" },
      { name: "Natural language processing", icon: "language" },
      { name: "Data analysis", icon: "chart" },
    ],
  },
  {
    label: "Robotics",
    skills: [
      { name: "Arduino", core: true, logo: "/images/skills/arduino.svg" },
      { name: "Raspberry Pi", logo: "/images/skills/raspberrypi.svg" },
      { name: "Linux", logo: "/images/skills/linux.webp" },
      { name: "Robot development", core: true, icon: "robot" },
      { name: "Simulation", icon: "simulation" },
    ],
  },
];

// Details are copied from the owner's certificates.
export const certificates: Certificate[] = [
  {
    id: "python-data-science",
    title: "Python for Data Science & AI: Hands-On Development",
    issuer: "IBM, through Coursera",
    issuedAt: "December 2026",
    detail: null,
    credentialUrl: "https://coursera.org/verify/C7N9U4E5EKIR",
    image: "/images/certificates/ibm-python-data-science.webp",
    imageHeight: 1227,
  },
  {
    id: "computer-vision",
    title: "Python for Computer Vision with OpenCV and Deep Learning",
    issuer: "Udemy",
    issuedAt: "March 2025",
    detail: null,
    credentialUrl: "https://ude.my/UC-a92a34df-b0a5-40cd-8b67-6752d51efd8a",
    image: "/images/certificates/computer-vision.webp",
    imageHeight: 1190,
  },
  {
    id: "data-science-ml",
    title: "Data Science & Machine Learning",
    issuer: "Microsoft Student Club EELU",
    // Dated 11-4-2025; the day and month order is not clear.
    issuedAt: "2025",
    detail: null,
    credentialUrl: null,
    image: "/images/certificates/data-science-ml.webp",
    imageHeight: 1159,
  },
  {
    id: "n8n-automation",
    title: "n8n Automation",
    issuer: "IEEE SIGHT, Hashemite University",
    issuedAt: null,
    detail: null,
    credentialUrl: null,
    image: "/images/certificates/n8n-automation.webp",
    imageHeight: 1131,
  },
  {
    id: "careers-age-of-ai",
    title: "Careers and Business in the Age of AI",
    issuer: "UnoFirm",
    issuedAt: "December 2026",
    detail: "Workshop attendance",
    credentialUrl: null,
    image: "/images/certificates/careers-age-of-ai.webp",
    imageHeight: 1131,
  },
];

/** Shown when a message could not be sent. The owner made it public. */
export const contactEmail = "saeed.montaser.ai@gmail.com";

export const socialLinks: SocialLink[] = [
  {
    platform: "github",
    label: "GitHub",
    url: "https://github.com/Saeed-Ghazal",
  },
  {
    platform: "linkedin",
    label: "LinkedIn",
    url: "https://www.linkedin.com/in/saeed-ghazal-a81941302/",
  },
  {
    platform: "youtube",
    label: "YouTube",
    url: "https://www.youtube.com/@SaeedGhazal-x2f7n",
  },
  {
    platform: "instagram",
    label: "Instagram",
    url: "https://www.instagram.com/saeed_ghazalll/",
  },
];
