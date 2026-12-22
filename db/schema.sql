-- TeamUp MySQL Database Schema
-- Project: TeamUp — Student Collaboration & Team Formation Platform (SDG 4 - Quality Education)
-- Matches the Three-Tier Architecture & ER Diagram from the Project Report and Presentation.

CREATE DATABASE IF NOT EXISTS teamup_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE teamup_db;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS reports;
DROP TABLE IF EXISTS announcements;
DROP TABLE IF EXISTS feedback;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS messages;
DROP TABLE IF EXISTS applications;
DROP TABLE IF EXISTS team_requirements;
DROP TABLE IF EXISTS team_members;
DROP TABLE IF EXISTS teams;
DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS student_skills;
DROP TABLE IF EXISTS skills;
DROP TABLE IF EXISTS student_profiles;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS colleges;

SET FOREIGN_KEY_CHECKS = 1;

-- 1. College Community Table
CREATE TABLE colleges (
  college_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  short_name VARCHAR(40) NOT NULL,
  email_domain VARCHAR(100) NOT NULL,
  city VARCHAR(100) NOT NULL,
  description TEXT,
  allow_cross_college TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. User / Student Account Table
CREATE TABLE users (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  usn VARCHAR(40) NOT NULL UNIQUE,
  role ENUM('student', 'team_leader', 'college_admin', 'platform_admin') NOT NULL DEFAULT 'student',
  college_id INT NOT NULL,
  account_status ENUM('active', 'suspended', 'pending') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_college FOREIGN KEY (college_id) REFERENCES colleges(college_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 3. Student Profile Table (1:1 with users)
CREATE TABLE student_profiles (
  user_id INT PRIMARY KEY,
  branch VARCHAR(100) NOT NULL DEFAULT 'Computer Science & Engineering',
  semester INT NOT NULL DEFAULT 4,
  bio TEXT,
  experience TEXT,
  interests VARCHAR(500) DEFAULT '',
  availability ENUM('Available', 'Looking for Team', 'Busy') NOT NULL DEFAULT 'Available',
  phone VARCHAR(30) DEFAULT '',
  github_url VARCHAR(255) DEFAULT '',
  linkedin_url VARCHAR(255) DEFAULT '',
  show_contact_to_teammates TINYINT(1) NOT NULL DEFAULT 1,
  cross_college_visible TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_profiles_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. Master Skill Catalog
CREATE TABLE skills (
  skill_id INT AUTO_INCREMENT PRIMARY KEY,
  skill_name VARCHAR(80) NOT NULL UNIQUE,
  category ENUM('Technical', 'Design', 'Management', 'Sports', 'Cultural', 'Academic') NOT NULL DEFAULT 'Technical'
) ENGINE=InnoDB;

-- 5. Junction Table: Student <-> Skill (M:N)
CREATE TABLE student_skills (
  student_skill_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  skill_id INT NOT NULL,
  proficiency ENUM('Beginner', 'Intermediate', 'Advanced') NOT NULL DEFAULT 'Intermediate',
  UNIQUE KEY uq_student_skill (user_id, skill_id),
  CONSTRAINT fk_ss_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_ss_skill FOREIGN KEY (skill_id) REFERENCES skills(skill_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 6. Events & Opportunities Table
CREATE TABLE events (
  event_id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  category ENUM('Hackathon', 'Coding', 'Sports', 'Cultural', 'Project') NOT NULL,
  event_date DATE NOT NULL,
  venue VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  eligibility VARCHAR(255) NOT NULL DEFAULT 'Open to all undergraduate & postgraduate students',
  min_team_size INT NOT NULL DEFAULT 2,
  max_team_size INT NOT NULL DEFAULT 4,
  organizer VARCHAR(150) NOT NULL,
  college_id INT NULL,
  created_by INT NOT NULL,
  status ENUM('open', 'upcoming', 'closed') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_events_college FOREIGN KEY (college_id) REFERENCES colleges(college_id) ON DELETE SET NULL,
  CONSTRAINT fk_events_creator FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 7. Teams Table
CREATE TABLE teams (
  team_id INT AUTO_INCREMENT PRIMARY KEY,
  team_name VARCHAR(120) NOT NULL,
  description TEXT,
  event_id INT NOT NULL,
  leader_id INT NOT NULL,
  college_id INT NOT NULL,
  max_members INT NOT NULL DEFAULT 4,
  status ENUM('recruiting', 'full', 'closed') NOT NULL DEFAULT 'recruiting',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_team_name_event (team_name, event_id),
  CONSTRAINT fk_teams_event FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE,
  CONSTRAINT fk_teams_leader FOREIGN KEY (leader_id) REFERENCES users(user_id) ON DELETE RESTRICT,
  CONSTRAINT fk_teams_college FOREIGN KEY (college_id) REFERENCES colleges(college_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 8. Team Membership Junction Table (M:N)
CREATE TABLE team_members (
  membership_id INT AUTO_INCREMENT PRIMARY KEY,
  team_id INT NOT NULL,
  user_id INT NOT NULL,
  member_role VARCHAR(80) NOT NULL DEFAULT 'Member',
  status ENUM('active', 'left', 'removed') NOT NULL DEFAULT 'active',
  joined_on TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_team_member (team_id, user_id),
  CONSTRAINT fk_tm_team FOREIGN KEY (team_id) REFERENCES teams(team_id) ON DELETE CASCADE,
  CONSTRAINT fk_tm_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. Team Requirements / Vacant Positions (TEAM_REQ in ER diagram)
CREATE TABLE team_requirements (
  req_id INT AUTO_INCREMENT PRIMARY KEY,
  team_id INT NOT NULL,
  role_title VARCHAR(100) NOT NULL,
  skill_id INT NULL,
  skill_name VARCHAR(80) NOT NULL,
  slots_needed INT NOT NULL DEFAULT 1,
  slots_filled INT NOT NULL DEFAULT 0,
  is_replacement TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('open', 'filled', 'closed') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_req_team FOREIGN KEY (team_id) REFERENCES teams(team_id) ON DELETE CASCADE,
  CONSTRAINT fk_req_skill FOREIGN KEY (skill_id) REFERENCES skills(skill_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 10. Applications / Join Requests & Invitations Table
CREATE TABLE applications (
  application_id INT AUTO_INCREMENT PRIMARY KEY,
  team_id INT NOT NULL,
  user_id INT NOT NULL,
  req_id INT NULL,
  application_type ENUM('join_request', 'invitation') NOT NULL DEFAULT 'join_request',
  message VARCHAR(500) DEFAULT '',
  status ENUM('pending', 'accepted', 'rejected') NOT NULL DEFAULT 'pending',
  applied_on TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  decided_on TIMESTAMP NULL,
  CONSTRAINT fk_app_team FOREIGN KEY (team_id) REFERENCES teams(team_id) ON DELETE CASCADE,
  CONSTRAINT fk_app_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_app_req FOREIGN KEY (req_id) REFERENCES team_requirements(req_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 11. Messages Table (Team Workspace Chat & Direct Messages)
CREATE TABLE messages (
  message_id INT AUTO_INCREMENT PRIMARY KEY,
  team_id INT NULL,
  sender_id INT NOT NULL,
  receiver_id INT NULL,
  content TEXT NOT NULL,
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_msg_team FOREIGN KEY (team_id) REFERENCES teams(team_id) ON DELETE CASCADE,
  CONSTRAINT fk_msg_sender FOREIGN KEY (sender_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_msg_receiver FOREIGN KEY (receiver_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 12. Notifications Table
CREATE TABLE notifications (
  notification_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  type VARCHAR(60) NOT NULL,
  title VARCHAR(180) NOT NULL,
  body VARCHAR(500) NOT NULL,
  link VARCHAR(255) DEFAULT '',
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 13. Collaboration Feedback Table
CREATE TABLE feedback (
  feedback_id INT AUTO_INCREMENT PRIMARY KEY,
  team_id INT NOT NULL,
  from_user_id INT NOT NULL,
  to_user_id INT NOT NULL,
  rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment VARCHAR(500) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_feedback_pair (team_id, from_user_id, to_user_id),
  CONSTRAINT fk_fb_team FOREIGN KEY (team_id) REFERENCES teams(team_id) ON DELETE CASCADE,
  CONSTRAINT fk_fb_from FOREIGN KEY (from_user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_fb_to FOREIGN KEY (to_user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 14. College Community Announcements Table
CREATE TABLE announcements (
  announcement_id INT AUTO_INCREMENT PRIMARY KEY,
  college_id INT NOT NULL,
  author_id INT NOT NULL,
  title VARCHAR(180) NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ann_college FOREIGN KEY (college_id) REFERENCES colleges(college_id) ON DELETE CASCADE,
  CONSTRAINT fk_ann_author FOREIGN KEY (author_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 15. Moderation Reports Table
CREATE TABLE reports (
  report_id INT AUTO_INCREMENT PRIMARY KEY,
  reporter_id INT NOT NULL,
  reported_user_id INT NOT NULL,
  reason VARCHAR(160) NOT NULL,
  details TEXT,
  status ENUM('open', 'reviewed', 'resolved', 'dismissed') NOT NULL DEFAULT 'open',
  reviewed_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_rep_reporter FOREIGN KEY (reporter_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_rep_reported FOREIGN KEY (reported_user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_rep_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE INDEX idx_events_category_status ON events(category, status);
CREATE INDEX idx_teams_event_status ON teams(event_id, status);
CREATE INDEX idx_app_team_user_status ON applications(team_id, user_id, status);
CREATE INDEX idx_msg_team_sent ON messages(team_id, sent_at);
CREATE INDEX idx_notif_user_read ON notifications(user_id, is_read);
