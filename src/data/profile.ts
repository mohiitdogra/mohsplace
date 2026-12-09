export type SocialId = "github" | "instagram";

export type SocialLink = {
  id: SocialId;
  platform: string;
  username: string;
  href: string;
};

export const portfolioProfile = {
  name: "Mohit Dogra",
  brand: "mohsplace",
  role: "Web Developer & Designer",
  headline:
    "Building minimal, functional web applications — where clean structure meets tactile interaction.",
  bio: "I design and build full-stack and interactive web experiences with an emphasis on clarity, responsiveness, and thoughtful detail. Every project starts with a quiet canvas and a focus on how people actually use it.",
  location: "India",
  availability: "Open to collaborations & new projects",
  email: "mohiitdogra@gmail.com",
} as const;

export const socialLinks: SocialLink[] = [
  {
    id: "github",
    platform: "GitHub",
    username: "mohiitdogra",
    href: "https://github.com/mohiitdogra",
  },
  {
    id: "instagram",
    platform: "Instagram",
    username: "mohittdogra",
    href: "https://instagram.com/mohittdogra",
  },
];
