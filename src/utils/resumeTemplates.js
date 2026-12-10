/**
 * Resume & Cover Letter generation helpers for JobSaathi.
 * Dynamically tailors master profile data to match the target job description.
 */

// Simple keyword matching helper
function getMatchingSkills(profileSkills, jobSkills) {
  return profileSkills.filter(skill => 
    jobSkills.some(js => js.toLowerCase() === skill.toLowerCase())
  );
}

function getMissingSkills(profileSkills, jobSkills) {
  return jobSkills.filter(js => 
    !profileSkills.some(skill => skill.toLowerCase() === js.toLowerCase())
  );
}

// Generate tailored summary based on company and role
export function generateTailoredSummary(profile, job) {
  const matches = getMatchingSkills(profile.skills, job.jd.skills);
  const matchStr = matches.slice(0, 3).join(", ");
  
  return `Detail-oriented and motivated B.Tech Computer Science graduate seeking to leverage hands-on knowledge of ${matchStr || "software development tools"} to contribute to the engineering team at ${job.company}. Passionate about building robust backend APIs and high-quality frontend interfaces. Eager to apply academic training in algorithms and database management within a dynamic, fast-paced environment like ${job.company}'s ${job.role} team.`;
}

// Re-write project bullet points to highlight skills matching the JD
export function getTailoredProjects(profile, job) {
  const jobSkillsLower = job.jd.skills.map(s => s.toLowerCase());
  
  return profile.projects.map(proj => {
    // Find which skills of this project are in the job description
    const projectSkills = proj.tech || [];
    const matchedProjectSkills = projectSkills.filter(s => jobSkillsLower.includes(s.toLowerCase()));
    
    // Tailored bullet points
    let points = [...proj.descriptionPoints];
    if (matchedProjectSkills.length > 0) {
      // Add a tailored first bullet highlighting the matching tech stack
      points.unshift(`Architected software capabilities emphasizing ${matchedProjectSkills.join(" and ")}, matching the technical stack specified for the ${job.role} role.`);
    }
    
    return {
      title: proj.title,
      tech: proj.tech,
      descriptionPoints: points.slice(0, 3) // limit to 3 clean bullets
    };
  });
}

// Generate a tailored cover letter
export function generateCoverLetter(profile, job) {
  const matches = getMatchingSkills(profile.skills, job.jd.skills);
  const matchStr = matches.slice(0, 4).join(", ");
  
  const p1 = `Dear Hiring Team at ${job.company},

I am writing to express my strong interest in the ${job.role} opening at ${job.company}, as advertised on your official careers page. As a final-year Computer Science student with a solid academic foundation and practical project experience, I have long admired ${job.company}'s reputation for innovation and technology delivery, and I would be thrilled to start my career with your team.`;

  const p2 = `My technical background aligns closely with the requirements of the role. I have developed a strong mastery of ${matchStr || "software engineering concepts"}, which has enabled me to build projects such as a full-stack job tracking board and a database-driven analytics app. Through my coursework and hands-on coding, I have developed disciplined software development habits, including writing clean code, writing SQL optimizations, and managing version control. I am confident that these skills will allow me to immediately add value to your projects.`;

  const p3 = `Thank you for your time and consideration. I have attached my tailored resume for your review and look forward to the opportunity to discuss how my academic training and project experience make me a great fit for ${job.company}.

Sincerely,
${profile.name}
${profile.email} | ${profile.phone}
${profile.location}`;

  return {
    paragraphs: [p1, p2, p3],
    fullText: `${p1}\n\n${p2}\n\n${p3}`
  };
}

// Calculate match score dynamically
export function calculateMatchScore(profileSkills, jobSkills) {
  if (!jobSkills || jobSkills.length === 0) return 100;
  const matches = getMatchingSkills(profileSkills, jobSkills);
  const ratio = matches.length / jobSkills.length;
  
  // Base score 40% for basic profile alignment, + 60% proportional to matching skills
  const baseScore = 40;
  const skillContribution = Math.round(ratio * 60);
  const score = baseScore + skillContribution;
  
  return Math.min(100, Math.max(0, score));
}
