import { AccessSecuritySection } from './access-security-section'
import { ExamExperienceSection } from './exam-experience-section'
import { FeaturesSection } from './features-section'
import { HeroSection } from './hero-section'
import { LandingFooter } from './landing-footer'
import { SiteHeader } from './site-header'
import { WorkspacesSection } from './workspaces-section'
import { DocumentTitle } from '@/lib/document-title'

export function LandingPage() {
  return (
    <div className="bg-background text-foreground min-h-svh">
      <DocumentTitle title="IELTS Practice" />
      <SiteHeader />
      <main>
        <HeroSection />
        <FeaturesSection />
        <WorkspacesSection />
        <ExamExperienceSection />
        <AccessSecuritySection />
      </main>
      <LandingFooter />
    </div>
  )
}
