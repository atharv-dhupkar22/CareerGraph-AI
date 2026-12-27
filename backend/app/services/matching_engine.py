
import threading
import numpy as np

from fastembed import TextEmbedding
from app.services.resume_parser import extract_skills


MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"

_model = None
_model_lock = threading.Lock()


class LazyModel:
    """Load the lightweight ONNX embedding model on demand."""

    def encode(self, texts, normalize_embeddings=True):
        global _model

        if _model is None:
            with _model_lock:
                if _model is None:
                    print("Loading lightweight ONNX AI model...")
                    _model = TextEmbedding(
                        model_name=MODEL_NAME,
                        threads=2
                    )
                    print("ONNX AI model loaded successfully.")

        embeddings = np.array(
            list(_model.embed(texts)),
            dtype=np.float32
        )

        if normalize_embeddings:
            norms = np.linalg.norm(
                embeddings, axis=1, keepdims=True
            )
            embeddings = embeddings / np.maximum(norms, 1e-12)

        return embeddings


model = LazyModel()


def calculate_semantic_similarity(
    resume_text: str,
    job_description: str
) -> float:

    embeddings = model.encode(
        [resume_text, job_description],
        normalize_embeddings=True
    )

    similarity = float(embeddings[0] @ embeddings[1])
    score = similarity * 100

    return round(max(0, min(score, 100)), 2)


def analyze_skill_gap(
    resume_text: str,
    job_description: str
) -> dict:

    resume_skills = extract_skills(resume_text)
    required_skills = extract_skills(job_description)

    matching_skills = [
        skill for skill in required_skills
        if skill in resume_skills
    ]

    missing_skills = [
        skill for skill in required_skills
        if skill not in resume_skills
    ]

    skill_score = (
        len(matching_skills) / len(required_skills) * 100
        if required_skills else 0
    )

    return {
        "resume_skills": resume_skills,
        "required_skills": required_skills,
        "matching_skills": matching_skills,
        "missing_skills": missing_skills,
        "skill_match_percentage": round(skill_score, 2)
    }


def analyze_job_match(
    resume_text: str,
    job_description: str
) -> dict:

    if not resume_text.strip():
        raise ValueError("Resume text cannot be empty.")

    if not job_description.strip():
        raise ValueError("Job description cannot be empty.")

    semantic_score = calculate_semantic_similarity(
        resume_text,
        job_description
    )

    skill_analysis = analyze_skill_gap(
        resume_text,
        job_description
    )

    skill_score = skill_analysis["skill_match_percentage"]

    overall_score = (
        semantic_score * 0.60
        + skill_score * 0.40
    )

    return {
        "semantic_similarity": semantic_score,
        "skill_match_percentage": skill_score,
        "overall_match_percentage": round(overall_score, 2),
        **skill_analysis
    }
