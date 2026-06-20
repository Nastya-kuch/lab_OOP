import { Link } from 'react-router-dom';

export default function Header(){
    return(
        <nav className="bg-slate-900 border-b border-slate-700 px-6 py-4">
        <div className="flex items-center justify-between">
        {/* Логотип / Название приложения */}
        <Link to="/" className="text-white text-xl font-bold hover:text-blue-400 transition">
            My App
        </Link>
        

        <div className="flex gap-4">
            <Link to="/" className="text-slate-300 hover:text-white transition">
            Gallery
            </Link>
            <Link to="/editor/new" className="text-slate-300 hover:text-white transition">
            Create
            </Link>
        </div>
        </div>
    </nav>
    );
}