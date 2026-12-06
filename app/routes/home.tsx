import type { Route } from "./+types/home";
import Navbar from "~/components/Navbar";
import { resumes } from "../../constants";
import ResumeCard from "~/components/ResumeCard"
import {usePuterStore} from "~/lib/puter";
// import {useLocation, useNavigate} from "react-router";
import {Link, useNavigate} from "react-router";
import {useEffect,useState} from "react";

export function meta({}: Route.MetaArgs) {
    return [
        { title: "Resumer" },
        {
            name: "description",
            content: "Welcome to AI Resume analyser for your job",
        },
    ];
}

export default function Home() {
    const { auth, kv, fs } = usePuterStore();
    const navigate = useNavigate();
    const [resumes, setResumes] = useState<Resume[]>([]);
    const [loadingResumes, setLoadingResumes] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    useEffect(() => {
        if(!auth.isAuthenticated) navigate('/auth?next=/');
    }, [auth.isAuthenticated])

    useEffect(() => {
        const loadResumes = async () => {
            setLoadingResumes(true);

            const resumes = (await kv.list('resume:*', true)) as KVItem[];

            const parsedResumes = resumes
                ?.map((resume) => {
                    try {
                        return JSON.parse(resume.value) as Resume;
                    } catch {
                        return null;
                    }
                })
                .filter((r): r is Resume => r !== null);

            setResumes(parsedResumes || []);
            setLoadingResumes(false);
        }

        loadResumes()
    }, []);

    const handleDeleteResume = async (id: string) => {
        const target = resumes.find((r) => r.id === id);
        if (!target) return;

        setDeletingId(id);
        try {
            if (target.resumePath) await fs.delete(target.resumePath).catch(() => {});
            if (target.imagePath) await fs.delete(target.imagePath).catch(() => {});
            await kv.delete(`resume:${id}`);
            setResumes((prev) => prev.filter((r) => r.id !== id));
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <main className="bg-[url('/images/bg-main.svg')] bg-cover">
            <Navbar />

            <section className="main-section">
                <div className="page-heading py-16">
                    <h1>Track Your Applications & Resume Ratings</h1>
                    {!loadingResumes && resumes?.length === 0 ? (
                        <h2>No resumes found. Upload your first resume to get feedback.</h2>
                    ): (
                        <h2>Review your submissions and check AI-powered feedback.</h2>
                    )}
                </div>
                {loadingResumes && (
                    <div className="flex flex-col items-center justify-center">
                        <img src="/images/resume-scan-2.gif" className="w-[200px]" />
                    </div>
                )}

                {!loadingResumes && resumes?.length>0 && (
                    <div className="resumes-section">
                        {resumes.length > 0 && (
                            <div className="resumes-section">
                                {resumes.map((resume) => (
                                    <ResumeCard
                                        key={resume.id}
                                        resume={resume}
                                        onDelete={handleDeleteResume}
                                        isDeleting={deletingId === resume.id}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {!loadingResumes && resumes?.length === 0 && (
                    <div className="flex flex-col items-center justify-center mt-10 gap-4">
                        <Link to="/upload" className="primary-button w-fit text-xl font-semibold">
                            Upload Resume
                        </Link>
                    </div>
                )}
            </section>

        </main>
    );
}