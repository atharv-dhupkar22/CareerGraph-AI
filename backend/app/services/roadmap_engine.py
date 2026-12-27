
ROADMAP_RESOURCES = {
    "Python": "https://docs.python.org/3/tutorial/",
    "Java": "https://dev.java/learn/",
    "JavaScript": "https://developer.mozilla.org/en-US/docs/Web/JavaScript",
    "TypeScript": "https://www.typescriptlang.org/docs/",
    "React": "https://react.dev/learn",
    "Next.js": "https://nextjs.org/learn",
    "Node.js": "https://nodejs.org/en/learn",
    "Django": "https://docs.djangoproject.com/en/stable/intro/",
    "FastAPI": "https://fastapi.tiangolo.com/tutorial/",
    "SQL": "https://www.postgresql.org/docs/current/tutorial.html",
    "PostgreSQL": "https://www.postgresql.org/docs/current/tutorial.html",
    "MongoDB": "https://learn.mongodb.com/",
    "Machine Learning": "https://scikit-learn.org/stable/getting_started.html",
    "Deep Learning": "https://pytorch.org/tutorials/",
    "Artificial Intelligence": "https://huggingface.co/learn",
    "NLP": "https://huggingface.co/learn/nlp-course/",
    "TensorFlow": "https://www.tensorflow.org/tutorials",
    "PyTorch": "https://pytorch.org/tutorials/",
    "Pandas": "https://pandas.pydata.org/docs/getting_started/",
    "NumPy": "https://numpy.org/learn/",
    "Scikit-learn": "https://scikit-learn.org/stable/getting_started.html",
    "Power BI": "https://learn.microsoft.com/en-us/training/powerplatform/power-bi",
    "Tableau": "https://www.tableau.com/learn/training",
    "Excel": "https://support.microsoft.com/excel",
    "AWS": "https://skillbuilder.aws/",
    "Docker": "https://docs.docker.com/get-started/",
    "Git": "https://git-scm.com/doc",
    "REST API": "https://fastapi.tiangolo.com/tutorial/",
    "HTML": "https://developer.mozilla.org/en-US/docs/Learn_web_development",
    "CSS": "https://developer.mozilla.org/en-US/docs/Web/CSS",
    "Tailwind CSS": "https://tailwindcss.com/docs",
    "Elasticsearch": "https://www.elastic.co/guide/en/elasticsearch/reference/current/getting-started.html",
    "FAISS": "https://github.com/facebookresearch/faiss/wiki"
}


def generate_learning_roadmap(
    missing_skills: list,
    target_role: str
) -> dict:

    if not missing_skills:
        return {
            "target_role": target_role,
            "message": "You already have all identified skills for this role.",
            "roadmap": {
                "days_30": [],
                "days_60": [],
                "days_90": []
            }
        }

    # Divide missing skills into three learning stages.
    total = len(missing_skills)

    first_stage = max(1, (total + 2) // 3)
    second_stage = max(1, (total - first_stage + 1) // 2)

    skills_30 = missing_skills[:first_stage]

    skills_60 = missing_skills[
        first_stage:first_stage + second_stage
    ]

    skills_90 = missing_skills[
        first_stage + second_stage:
    ]

    def create_tasks(skills, period):

        tasks = []

        for skill in skills:

            tasks.append({
                "skill": skill,
                "objective": (
                    f"Learn {skill} fundamentals and "
                    f"complete practical exercises."
                    if period == "Foundation"
                    else f"Practice {skill} through hands-on "
                         f"projects and implementation."
                ),
                "learning_resource": ROADMAP_RESOURCES.get(
                    skill,
                    "https://www.freecodecamp.org/learn/"
                )
            })

        return tasks

    return {
        "target_role": target_role,
        "message": "Personalized learning roadmap generated.",
        "roadmap": {
            "days_30": {
                "focus": "Foundation and fundamentals",
                "tasks": create_tasks(
                    skills_30, "Foundation"
                )
            },
            "days_60": {
                "focus": "Practical implementation",
                "tasks": create_tasks(
                    skills_60, "Practice"
                )
            },
            "days_90": {
                "focus": "Advanced learning and projects",
                "tasks": create_tasks(
                    skills_90, "Advanced"
                )
            }
        }
    }
