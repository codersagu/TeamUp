-- TeamUp Seed Data
-- Demo Password for all seeded accounts: Password123!

USE teamup_db;

INSERT INTO colleges (college_id, name, short_name, email_domain, city, description, allow_cross_college) VALUES
(1, 'KLE Technological University', 'KLE Tech', 'kletech.ac.in', 'Hubballi', 'KLE Technological University — B.V.B. Campus innovation, engineering, sports, and cultural community.', 1),
(2, 'SDM College of Engineering & Technology', 'SDMCET', 'sdmcet.ac.in', 'Dharwad', 'Collaborative engineering student community in Dharwad participating in inter-college hackathons and fests.', 1),
(3, 'BMS College of Engineering', 'BMSCE', 'bmsce.ac.in', 'Bengaluru', 'Technical clubs, coding societies, and cultural teams open to cross-college collaboration.', 1);

-- Password hash below corresponds to: Password123!
INSERT INTO users (user_id, name, email, password_hash, usn, role, college_id, account_status) VALUES
(1, 'Supreeth Kumashikar', 'supreeth@kletech.ac.in', '$2a$10$.MQSMP/AG.y20opuJkG/BObjWYJVG/2IDXnI6VEbT2fggAWDbLfmi', '01FE25BCS184', 'team_leader', 1, 'active'),
(2, 'Vijay M H', 'vijay@kletech.ac.in', '$2a$10$.MQSMP/AG.y20opuJkG/BObjWYJVG/2IDXnI6VEbT2fggAWDbLfmi', '01FE25BCS159', 'student', 1, 'active'),
(3, 'Sagar M M', 'sagar@kletech.ac.in', '$2a$10$.MQSMP/AG.y20opuJkG/BObjWYJVG/2IDXnI6VEbT2fggAWDbLfmi', '01FE25BCS199', 'team_leader', 1, 'active'),
(4, 'Mahesh M D', 'mahesh@kletech.ac.in', '$2a$10$.MQSMP/AG.y20opuJkG/BObjWYJVG/2IDXnI6VEbT2fggAWDbLfmi', '01FE25BCS157', 'student', 1, 'active'),
(5, 'Ananya Kulkarni', 'ananya@kletech.ac.in', '$2a$10$.MQSMP/AG.y20opuJkG/BObjWYJVG/2IDXnI6VEbT2fggAWDbLfmi', '01FE25BCS201', 'student', 1, 'active'),
(6, 'Rohan Deshmukh', 'rohan@sdmcet.ac.in', '$2a$10$.MQSMP/AG.y20opuJkG/BObjWYJVG/2IDXnI6VEbT2fggAWDbLfmi', '2SD24CS042', 'student', 2, 'active'),
(7, 'Dr. Meera Joshi', 'collegeadmin@kletech.ac.in', '$2a$10$.MQSMP/AG.y20opuJkG/BObjWYJVG/2IDXnI6VEbT2fggAWDbLfmi', 'KLEFAC001', 'college_admin', 1, 'active'),
(8, 'TeamUp Admin', 'admin@teamup.edu', '$2a$10$.MQSMP/AG.y20opuJkG/BObjWYJVG/2IDXnI6VEbT2fggAWDbLfmi', 'SYSADMIN01', 'platform_admin', 1, 'active');

INSERT INTO student_profiles (user_id, branch, semester, bio, experience, interests, availability, phone, github_url, linkedin_url, show_contact_to_teammates, cross_college_visible) VALUES
(1, 'Computer Science & Engineering', 4, 'Full-stack builder passionate about Node.js, MySQL, and educational platforms.', 'Built REST APIs and campus tools during SE-WT labs.', 'Hackathons, Web Development, EdTech, SDG 4', 'Available', '+91 98450 11001', 'https://github.com/supreeth', 'https://linkedin.com/in/supreeth', 1, 1),
(2, 'Computer Science & Engineering', 4, 'Frontend developer focused on clean React interfaces, CSS Grid, and accessibility.', 'UI lead for campus coding club portal.', 'Hackathons, UI/UX, Frontend, Coding Contests', 'Looking for Team', '+91 98450 11002', 'https://github.com/vijay', '', 1, 1),
(3, 'Computer Science & Engineering', 4, 'Product thinker & Agile coordinator who loves turning student ideas into shipped demos.', 'Coordinated 2 inter-college design sprints.', 'Product Design, Hackathons, Cultural Fest, Badminton', 'Available', '+91 98450 11003', '', 'https://linkedin.com/in/sagar', 1, 1),
(4, 'Computer Science & Engineering', 4, 'Database architect & backend problem solver skilled in SQL modeling and algorithms.', 'Competitive programmer and MySQL tuning enthusiast.', 'Competitive Coding, Databases, AI/ML, Cricket', 'Looking for Team', '+91 98450 11004', 'https://github.com/mahesh', '', 1, 1),
(5, 'Electronics & Communication', 5, 'UI/UX designer and creative presenter bridging hardware prototypes and web dashboards.', 'Winner of Campus DesignVerse 2025.', 'UI/UX, Figma, IoT, Cultural Activities', 'Looking for Team', '+91 98450 11005', '', '', 1, 1),
(6, 'Information Science & Engineering', 6, 'ML engineer & Python/TypeScript developer open to inter-college hackathon teams.', 'Finalist at Smart India Hackathon internal round.', 'AI/ML, Hackathons, Open Source, Football', 'Looking for Team', '+91 98450 11006', 'https://github.com/rohan', '', 1, 1),
(7, 'Computer Science & Engineering', 8, 'Faculty Coordinator & College Community Administrator at KLE Technological University.', 'Mentoring student teams for hackathons and SDG initiatives.', 'Quality Education, Student Innovation, Mentoring', 'Busy', '', '', '', 0, 0),
(8, 'Platform Operations', 8, 'TeamUp Platform Administrator overseeing community safety and verified campuses.', 'Platform moderation and college onboarding.', 'Community Governance, EdTech', 'Busy', '', '', '', 0, 0);

INSERT INTO skills (skill_id, skill_name, category) VALUES
(1, 'React', 'Technical'),
(2, 'TypeScript', 'Technical'),
(3, 'Node.js', 'Technical'),
(4, 'MySQL', 'Technical'),
(5, 'Python', 'Technical'),
(6, 'Java', 'Technical'),
(7, 'UI/UX Design', 'Design'),
(8, 'Figma', 'Design'),
(9, 'Tailwind CSS', 'Technical'),
(10, 'Machine Learning', 'Technical'),
(11, 'Public Speaking', 'Academic'),
(12, 'Project Management', 'Management'),
(13, 'Cricket', 'Sports'),
(14, 'Badminton', 'Sports'),
(15, 'Stage Performance', 'Cultural'),
(16, 'Video Editing', 'Cultural');

INSERT INTO student_skills (user_id, skill_id, proficiency) VALUES
(1, 3, 'Advanced'),
(1, 4, 'Advanced'),
(1, 2, 'Intermediate'),
(1, 1, 'Intermediate'),
(2, 1, 'Advanced'),
(2, 9, 'Advanced'),
(2, 2, 'Intermediate'),
(2, 7, 'Intermediate'),
(3, 12, 'Advanced'),
(3, 11, 'Advanced'),
(3, 8, 'Intermediate'),
(3, 14, 'Intermediate'),
(4, 4, 'Advanced'),
(4, 5, 'Advanced'),
(4, 6, 'Intermediate'),
(4, 13, 'Intermediate'),
(5, 7, 'Advanced'),
(5, 8, 'Advanced'),
(5, 11, 'Intermediate'),
(5, 15, 'Intermediate'),
(6, 5, 'Advanced'),
(6, 10, 'Advanced'),
(6, 1, 'Intermediate'),
(6, 3, 'Intermediate');

INSERT INTO events (event_id, title, category, event_date, venue, description, eligibility, min_team_size, max_team_size, organizer, college_id, created_by, status) VALUES
(1, 'CodeSprint 2026 — SDG 4 EdTech Hackathon', 'Hackathon', '2027-01-18', 'KLE Tech Main Auditorium, Hubballi', '24-hour student hackathon building collaborative learning and quality education tools aligned with UN SDG 4.', 'Open to undergraduate students from all engineering branches', 2, 4, 'KLE Tech CSE Innovation Cell', 1, 7, 'open'),
(2, 'Campus League — Inter-Department Cricket & Badminton', 'Sports', '2027-01-25', 'KLE Tech Sports Complex', 'Annual campus sports tournament featuring mixed-branch squads and knockout fixtures.', 'Valid college ID card required', 4, 8, 'Department of Physical Education', 1, 7, 'open'),
(3, 'DesignVerse 2026 — UI/UX & Cultural Showcase', 'Cultural', '2027-02-04', 'Deshpande Auditorium, Hubballi', 'Blend creative storytelling, digital product design, and live stage pitching in collaborative teams.', 'Open to KLE Tech and partner campuses', 2, 4, 'KLE Design & Cultural Guild', NULL, 7, 'open'),
(4, 'AlgoArena — Regional Coding Contest', 'Coding', '2027-02-12', 'CSE Block Lab 3, KLE Tech', '3-hour ICPC-style team algorithmic programming competition focusing on data structures and graph theory.', 'Teams of 2–3 students', 2, 3, 'ACM Student Chapter', 1, 1, 'open'),
(5, 'Smart Campus IoT & AI Project Expo', 'Project', '2027-02-22', 'RH Kulkarni Innovation Hub', 'Inter-disciplinary mini-project and capstone exhibition showcasing practical campus sustainability solutions.', 'Open to 3rd–8th semester students', 2, 4, 'School of Computer Science', NULL, 7, 'upcoming');

INSERT INTO teams (team_id, team_name, description, event_id, leader_id, college_id, max_members, status) VALUES
(1, 'EduBridge Builders', 'Building an accessible peer-mentoring & study-group matcher for CodeSprint 2026.', 1, 1, 1, 4, 'recruiting'),
(2, 'PixelPitch Squad', 'Combining Figma design systems with live interactive prototypes for DesignVerse.', 3, 3, 1, 4, 'recruiting'),
(3, 'BinaryTitans', 'Practicing dynamic programming and graph algorithms for AlgoArena.', 4, 1, 1, 3, 'recruiting');

INSERT INTO team_members (team_id, user_id, member_role, status) VALUES
(1, 1, 'Backend & Team Leader', 'active'),
(1, 2, 'Frontend Developer', 'active'),
(2, 3, 'Product & Pitch Lead', 'active'),
(2, 5, 'UI/UX Designer', 'active'),
(3, 1, 'Team Leader', 'active'),
(3, 4, 'Algorithm Specialist', 'active');

INSERT INTO team_requirements (req_id, team_id, role_title, skill_id, skill_name, slots_needed, slots_filled, is_replacement, status) VALUES
(1, 1, 'UI/UX Designer', 7, 'UI/UX Design', 1, 0, 0, 'open'),
(2, 1, 'ML / Recommendation Engineer', 10, 'Machine Learning', 1, 0, 1, 'open'),
(3, 2, 'Frontend React Builder', 1, 'React', 1, 0, 0, 'open'),
(4, 2, 'Video & Stage Storyteller', 16, 'Video Editing', 1, 0, 0, 'open'),
(5, 3, 'Competitive Coder (Python/Java)', 5, 'Python', 1, 0, 1, 'open');

INSERT INTO applications (application_id, team_id, user_id, req_id, application_type, message, status) VALUES
(1, 1, 5, 1, 'join_request', 'Hi Supreeth! I have Figma & UI/UX experience from DesignVerse and would love to design EduBridge.', 'pending'),
(2, 1, 6, 2, 'invitation', 'Hey Rohan, we had a teammate drop out and need an ML engineer for our CodeSprint team!', 'pending');

INSERT INTO messages (team_id, sender_id, receiver_id, content) VALUES
(1, 1, NULL, 'Welcome to EduBridge Builders! Let us review the open UI/UX and ML roles before Friday.'),
(1, 2, NULL, 'Sounds great! I already drafted the React component wireframe for the matching view.'),
(NULL, 1, 5, 'Hi Ananya, saw your join request for EduBridge Builders — let us sync after 4 PM!');

INSERT INTO notifications (user_id, type, title, body, link, is_read) VALUES
(1, 'join_request', 'New join request for EduBridge Builders', 'Ananya Kulkarni applied for the UI/UX Designer role.', '/teams/1', 0),
(6, 'team_invitation', 'Invitation to join EduBridge Builders', 'Supreeth Kumashikar invited you to fill the replacement ML role.', '/teams/1', 0),
(2, 'team_update', 'Team workspace ready', 'EduBridge Builders workspace is live for CodeSprint 2026.', '/teams/1', 1);

INSERT INTO feedback (team_id, from_user_id, to_user_id, rating, comment) VALUES
(1, 1, 2, 5, 'Vijay delivered clean responsive React components ahead of schedule and communicated clearly.'),
(1, 2, 1, 5, 'Supreeth set up a rock-solid MySQL schema and API contract for our team.');

INSERT INTO announcements (college_id, author_id, title, content) VALUES
(1, 7, 'CodeSprint 2026 Registration & Team Formation Open', 'Students looking for teammates can create profiles, list their skills, and join open teams on TeamUp before January 12.'),
(1, 7, 'SDG 4 Collaborative Learning Initiative', 'Cross-branch and cross-semester teams are encouraged for this semester’s mini-projects and innovation challenges.');
