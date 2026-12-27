
from app.services.matching_engine import model
from app.services.resume_parser import extract_skills


CAREER_ROLES = [
    {
        "role": "Python Developer",
        "description": "Python programming, backend development, API development, Django, FastAPI and SQL.",
        "skills": [
            "Python", "Django", "FastAPI", "SQL",
            "PostgreSQL", "REST API", "Git"
        ]
    },
    {
        "role": "Backend Developer",
        "description": "Backend software engineering, REST APIs, database management, server-side programming and scalable applications.",
        "skills": [
            "Python", "Java", "Node.js", "FastAPI",
            "Django", "SQL", "PostgreSQL", "Docker", "Git"
        ]
    },
    {
        "role": "AI/ML Engineer",
        "description": "Artificial intelligence, machine learning, deep learning, NLP, model development and data processing.",
        "skills": [
            "Python", "Machine Learning", "Deep Learning",
            "Artificial Intelligence", "NLP",
            "TensorFlow", "PyTorch", "Pandas", "NumPy",
            "Scikit-learn"
        ]
    },
    {
        "role": "Data Analyst",
        "description": "Data analytics, SQL queries, data visualization, business intelligence, statistics and reporting.",
        "skills": [
            "Python", "SQL", "Pandas", "NumPy",
            "Power BI", "Tableau", "Excel"
        ]
    },
    {
        "role": "Full Stack Developer",
        "description": "Frontend and backend web development, React, JavaScript, TypeScript, databases and API integration.",
        "skills": [
            "HTML", "CSS", "JavaScript", "TypeScript",
            "React", "Next.js", "Node.js",
            "SQL", "MongoDB", "REST API", "Git"
        ]
    },
    {
        "role": "Cloud Developer",
        "description": "Cloud computing, AWS services, application deployment, Docker, infrastructure and backend development.",
        "skills": [
            "Python", "AWS", "Docker", "Git",
            "Java", "Node.js", "REST API"
        ]
    }
]


def recommend_career_roles(resume_text: str) -> list:
    """
    Recommend career roles using semantic similarity
    and technical skill coverage.
    """

    if not resume_text.strip():
        raise ValueError("Resume text cannot be empty.")

    resume_skills = extract_skills(resume_text)

    role_texts = [
        (
            career["role"] + ". "
            + career["description"] + ". "
            + "Required skills: "
            + ", ".join(career["skills"])
        )
        for career in CAREER_ROLES
    ]

    # Encode resume and all career descriptions together.
    embeddings = model.encode(
        [resume_text] + role_texts,
        normalize_embeddings=True
    )

    resume_embedding = embeddings[0]
    role_embeddings = embeddings[1:]

    recommendations = []

    for index, career in enumerate(CAREER_ROLES):

        semantic_score = float(
            resume_embedding @ role_embeddings[index]
        ) * 100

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

        final_score = (
            semantic_score * 0.60
            + skill_score * 0.40
        )

        recommendations.append({
            "role": career["role"],
            "match_percentage": round(
                max(0, min(final_score, 100)), 2
            ),
            "semantic_similarity": round(
                max(0, min(semantic_score, 100)), 2
            ),
            "skill_match_percentage": round(skill_score, 2),
            "matching_skills": matching_skills,
            "missing_skills": missing_skills
        })

    recommendations.sort(
        key=lambda item: item["match_percentage"],
        reverse=True
    )

    return recommendations
