import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { loadProjectIndex, deleteProject, type ProjectMeta } from '../lib/projectStorage';

export default function Gallery() {
    const [projects, setProjects] = useState<ProjectMeta[]>([]);
    const [loading, setLoading] = useState(true);

    const loadProjects = async () => {
        try {
            const list = await loadProjectIndex();
            setProjects(list);
        } catch {
            setProjects([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProjects();
    }, []);

    const handleDelete = async (e: React.MouseEvent, id: string) => {
        e.preventDefault(); // не переходим по ссылке
        if (!confirm('Удалить проект?')) return;
        await deleteProject(id);
        await loadProjects();
    };

    return (
        <div className="min-h-screen bg-slate-950 p-8">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-4xl font-bold text-white">Gallery</h1>
                <Link to="/editor/new">
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold transition"
                    >
                        + New Project
                    </motion.button>
                </Link>
            </div>

            {loading ? (
                <div className="text-center text-slate-400 mt-20">
                    <p>Загрузка...</p>
                </div>
            ) : projects.length === 0 ? (
                <div className="text-center text-slate-400 mt-20">
                    <p className="text-xl">Нет проектов</p>
                    <p className="mt-2">Нажми "New Project" чтобы создать первый</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {projects.map(project => (
                        <Link to={`/editor/${project.id}`} key={project.id}>
                            <motion.div
                                whileHover={{ scale: 1.03, y: -5 }}
                                className="bg-slate-800 rounded-lg p-5 cursor-pointer hover:bg-slate-700 transition-all relative"
                            >
                                <h2 className="text-white text-xl font-semibold">
                                    {project.name}
                                </h2>
                                <p className="text-slate-400 text-sm mt-2">
                                    Создан: {new Date(project.createdAt).toLocaleDateString()}
                                </p>
                                <p className="text-slate-400 text-sm">
                                    Изменён: {new Date(project.updatedAt).toLocaleDateString()}
                                </p>
                                <div className="mt-4 text-blue-400 text-sm">
                                    Открыть →
                                </div>

                                {/* Кнопка удаления */}
                                <button
                                    onClick={(e) => handleDelete(e, project.id)}
                                    className="absolute top-3 right-3 text-slate-500 hover:text-red-400 transition text-lg"
                                >
                                    ✕
                                </button>
                            </motion.div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}