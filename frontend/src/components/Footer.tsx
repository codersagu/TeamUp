import { Link } from 'react-router-dom';
import { BookOpen, Handshake } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white py-10">
      <div className="teamup-container grid gap-8 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0f4c81] text-white">
              <Handshake className="h-4 w-4" />
            </div>
            <span className="text-base font-bold text-slate-900">TeamUp</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Student Collaboration &amp; Team Formation Platform built for KLE Technological
            University and partner campuses — helping students find teammates, fill open roles,
            and participate in hackathons, sports, cultural fests, and projects.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-bold text-slate-900">SDG Alignment</h4>
          <div className="mt-3 space-y-2 text-sm text-slate-600">
            <p className="flex items-start gap-2">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
              <span>
                <strong>SDG 4 — Quality Education (Target 4.4):</strong> Encouraging collaborative
                learning, skill growth, and peer-to-peer knowledge sharing.
              </span>
            </p>
            <p className="text-xs text-slate-500">
              Supporting <strong>SDG 17 (Target 17.17)</strong>: Connecting students, organizers,
              and institutions across campus communities.
            </p>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-bold text-slate-900">Explore Platform</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>
              <Link to="/events" className="hover:text-[#0f4c81]">
                Browse Team Events
              </Link>
            </li>
            <li>
              <Link to="/teams" className="hover:text-[#0f4c81]">
                Open Teams &amp; Vacancies
              </Link>
            </li>
            <li>
              <Link to="/teammates" className="hover:text-[#0f4c81]">
                Skill-Based Teammate Discovery
              </Link>
            </li>
            <li>
              <Link to="/auth" className="hover:text-[#0f4c81]">
                Student Sign In / Register
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="teamup-container mt-8 border-t border-slate-100 pt-6 text-center text-xs text-slate-500">
        TeamUp • SE &amp; WT Project • KLE Technological University (Supreeth, Vijay, Sagar, Mahesh)
      </div>
    </footer>
  );
}
