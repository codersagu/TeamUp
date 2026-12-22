export type UserRole = 'student' | 'team_leader' | 'college_admin' | 'platform_admin';

export interface SkillItem {
  skillId: number;
  skillName: string;
  category: string;
  proficiency: 'Beginner' | 'Intermediate' | 'Advanced';
}

export interface StudentProfile {
  userId: number;
  name: string;
  usn: string;
  role: UserRole;
  collegeId: number;
  collegeName: string;
  collegeShortName: string;
  branch: string;
  semester: number;
  bio: string;
  experience: string;
  interests: string;
  availability: 'Available' | 'Looking for Team' | 'Busy';
  githubUrl: string;
  linkedinUrl: string;
  showContactToTeammates: boolean;
  crossCollegeVisible: boolean;
  email?: string;
  phone?: string;
  skills: SkillItem[];
  matchScore?: number;
  matchReasons?: string[];
  matchedSkills?: string[];
}

export interface CollegeItem {
  collegeId: number;
  name: string;
  shortName: string;
  emailDomain: string;
  city: string;
  description: string;
  allowCrossCollege: number;
  studentCount?: number;
  teamCount?: number;
}

export interface EventItem {
  eventId: number;
  title: string;
  category: 'Hackathon' | 'Coding' | 'Sports' | 'Cultural' | 'Project';
  eventDate: string;
  venue: string;
  description: string;
  eligibility: string;
  minTeamSize: number;
  maxTeamSize: number;
  organizer: string;
  collegeId: number | null;
  collegeShortName?: string;
  collegeName?: string;
  createdBy: number;
  createdByName?: string;
  status: 'open' | 'upcoming' | 'closed';
  teamsCount?: number;
  openVacanciesCount?: number;
}

export interface TeamRequirement {
  reqId: number;
  teamId?: number;
  roleTitle: string;
  skillName: string;
  slotsNeeded: number;
  slotsFilled: number;
  isReplacement: number;
  status: 'open' | 'filled' | 'closed';
}

export interface TeamSummary {
  teamId: number;
  teamName: string;
  description: string;
  eventId: number;
  eventTitle: string;
  eventCategory: string;
  eventDate: string;
  eventVenue?: string;
  leaderId: number;
  leaderName: string;
  collegeId: number;
  collegeShortName?: string;
  collegeName?: string;
  maxMembers: number;
  currentMembers: number;
  status: 'recruiting' | 'full' | 'closed';
  requirements: TeamRequirement[];
}

export interface NotificationItem {
  notificationId: number;
  type: string;
  title: string;
  body: string;
  link: string;
  isRead: number | boolean;
  createdAt: string;
}

export interface MessageItem {
  messageId: number;
  teamId?: number;
  senderId: number;
  receiverId?: number;
  senderName: string;
  content: string;
  sentAt: string;
}
