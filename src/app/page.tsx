import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { HeroSection } from "@/components/landing/hero-section";
import { SchoolInfoSection } from "@/components/landing/school-info-section";
import { SubjectCatalog } from "@/components/landing/subject-catalog";
import { TeacherDirectory } from "@/components/landing/teacher-directory";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <SchoolInfoSection />
        <TeacherDirectory />
        <SubjectCatalog />
      </main>
      <Footer />
    </div>
  );
}
