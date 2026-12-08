export type ProjectPreviewVariant = "editorial" | "arcade" | "minimal";

export type PortfolioProject = {
  id: string;
  title: string;
  description: string;
  category: string;
  year?: string;
  href: string;
  domain?: string;
  tags?: string[];
  image?: string;
  preview?: {
    headline: string;
    subline: string;
    variant?: ProjectPreviewVariant;
  };
};
