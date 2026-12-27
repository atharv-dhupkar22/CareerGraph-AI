
from app.services.matching_engine import model
from app.services.resume_parser import extract_skills

from sklearn.metrics.pairwise import cosine_similarity


# Career profiles used by the recommendation engine.
CAREER_ROLES = [
    {
        "role": "Python Developer",
        "description": "Python programming, backend development, "
                       "API development, Django, FastAPI and SQL.",
        "skills": [
            "Python", "Django", "FastAPI", "SQL",
            "PostgreSQL", "REST API", "Git"
        ]
    },
    {
        "role": "Backend Developer",
        "description": "Backend software engineering, REST APIs, "
                       "database management, server-side programming "
                       "and scalable applications.",
        "skills": [
            "Python", "Java", "Node.js", "FastAPI",
            "Django", "SQL", "PostgreSQL", "Docker", "Git"
        ]
    },
    {
        "role": "AI/ML Engineer",
        "description": "Artificial intelligence, machine learning, "
                       "deep learning, NLP, model development "
                       "and data processing.",
        "skills": [
            "Python", "Machine Learning", "Deep Learning",
            "Artificial Intelligence", "NLP",
            "TensorFlow", "PyTorch", "Pandas", "NumPy",
            "Scikit-learn"
        ]
    },
    {
        "role": "Data Analyst",
        "description": "Data analytics, SQL queries, data visualization, "
                       "business intelligence, statistics and reporting.",
        "skills": [
            "Python", "SQL", "Pandas", "NumPy",
            "Power BI", "Tableau", "Excel"
        ]
    },
    {
        "role": "Full Stack Developer",
        "description": "Frontend and backend web development, "
                       "React, JavaScript, TypeScript, databases "
                       "and API integration.",
        "skills": [
            "HTML", "CSS", "JavaScript", "TypeScript",
            "React", "Next.js", "Node.js",
            "SQL", "MongoDB", "REST API", "Git"
        ]
    },
    {
        "role": "Cloud Developer",
        "description": "Cloud computing, AWS services, "
                       "application deployment, Docker, "
                       "infrastructure and backend development.",
        "skills": [
            "Python", "AWS", "Docker", "Git",
            "Java", "Node.js", "REST API"
        ]
    }
]


def recommend_career_roles(resume_text: str) -> list:

    if not resume_text.strip():
        raise ValueError("Resume text cannot be empty.")

    resume_skills = extract_skills(resume_text)

    # Generate embedding for the resume.
    resume_embedding = model.encode(
        [resume_text],
        normalize_embeddings=True
    )

    recommendations = []

    for career in CAREER_ROLES:

        role_text = (
            career["role"] + ". "
            + career["description"] + ". "
            + "Required skills: "
            + ", ".join(career["skills"])
        )

        # Generate role embedding.
        role_embedding = model.encode(
            [role_text],
            normalize_embeddings=True
        )

        # Calculate semantic similarity.
        semantic_score = float(
            cosine_similarity(
                resume_embedding,
                role_embedding
            )[0][0]
        ) * 100

        # Identify skill coverage.
        matching_skills = [
            skill for skill in career["skills"]
            if skill in resume_skills
        ]

        missing_skills = [
            skill for skill in career["skills"]
            if skill not in resume_skills
        ]

        skill_score = (
            len(matching_skills) / len(career["skills"])
        ) * 100

        # Weighted recommendation score.
        final_score = (
            semantic_score * 0.60
            + skill_score * 0.40
        )

        recommendations.append({
            "role": career["role"],
            "match_percentage": round(final_score, 2),
            "semantic_similarity": round(
                semantic_score, 2
            ),
            "skill_match_percentage": round(
                skill_score, 2
            ),
            "matching_skills": matching_skills,
            "missing_skills": missing_skills
        })

    # Rank roles from highest to lowest score.
    recommendations.sort(
        key=lambda item: item["match_percentage"],
        reverse=True
    )

    return recommendations
