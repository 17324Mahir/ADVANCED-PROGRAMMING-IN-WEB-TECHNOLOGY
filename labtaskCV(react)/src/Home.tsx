import Header from './Header'
import Education from './Education'
import Skills from './Skills'
import Projects from './Projects'
import ProgrammingActivities from './ProgrammingActivities.tsx'
import ConferencePapers from './ConferencePapers.tsx'
function Home() {
  return (
    <div>
      <Header />
      <Education />
      <Skills />
      <Projects />
      <ProgrammingActivities />
      <ConferencePapers />
    </div>
  )
}
export default Home
