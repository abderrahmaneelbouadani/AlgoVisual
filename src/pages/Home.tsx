import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BookOpen, Play, ClipboardCheck, BarChart2,
  ArrowRight, Code2
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useSettingsStore } from '../store/settingsStore';
import { getMergedLessons, getMergedExercises } from '../lib/contentStore';
import { exercises as staticExercises } from '../data/exercises';

export default function Home() {
  const isDark = useSettingsStore((s) => s.theme) === 'dark';

  // lessonCount is synchronous (static-only lessons)
  const lessonCount = getMergedLessons().length;
  // exerciseCount starts with static count and updates when admin exercises load
  const [exerciseCount, setExerciseCount] = useState(staticExercises.length);

  useEffect(() => {
    getMergedExercises().then(list => setExerciseCount(list.length)).catch(() => {});
  }, []);

  const features = [
    { icon: BookOpen,      title: 'Cours structurés', desc: 'Leçons alignées sur les IO',  path: '/cours',      tag: `${lessonCount} leçon${lessonCount !== 1 ? 's' : ''}` },
    { icon: Play,          title: 'Visualiseur',       desc: 'Exécution pas à pas',          path: '/visualiseur', tag: 'Interactif' },
    { icon: ClipboardCheck,title: 'Exercices',         desc: 'QCM, Compléter, Problèmes',            path: '/exercices',  tag: `${exerciseCount} exercice${exerciseCount !== 1 ? 's' : ''}` },
    { icon: BarChart2,     title: 'Tableau de bord',   desc: 'Suivez votre progression',     path: '/dashboard',  tag: 'Stats' },
  ];
  
  return (
    <div className={`min-h-screen ${isDark ? 'bg-[#0C0E14]' : 'bg-gray-50'}`}>
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute inset-0" style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(99,102,241,0.15) 1px, transparent 0)',
            backgroundSize: '40px 40px'
          }} />
        </div>
        
        <div className="relative max-w-6xl mx-auto px-4 md:px-6 py-20 md:py-32">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 mb-6"
          >
            <div className="w-10 h-10 rounded-lg bg-[#6366F1] flex items-center justify-center">
              <Code2 className="w-5 h-5 text-white" />
            </div>
            <span className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>AlgoVisual</span>
            <span className="px-2 py-0.5 text-xs font-medium bg-[#6366F1]/20 text-[#818CF8] rounded">TC</span>
          </motion.div>
          
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`text-4xl md:text-6xl font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}
          >
            L'algorithmique,
            <br />vu de l'intérieur.
          </motion.h1>
          
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`text-lg mb-8 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}
          >
            Plateforme interactive - Votre exécuteur d'algorithmes préféré 
          </motion.p>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-wrap gap-3"
          >
            <Link to="/cours">
              <Button size="lg">
                Commencer <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link to="/visualiseur">
              <Button variant="ghost" size="lg">
                Voir le Visualiseur
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
      
      <section className="max-w-6xl mx-auto px-4 md:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Link to={feature.path}>
                  <Card hover className={isDark ? '' : 'bg-white border-gray-200'}>
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-11 h-11 rounded-lg bg-[#6366F1]/15 flex items-center justify-center">
                        <Icon className="w-5 h-5 text-[#818CF8]" />
                      </div>
                      <span className={`px-2 py-0.5 text-xs font-medium rounded ${isDark ? 'bg-[#1A1D2E] text-gray-400' : 'bg-gray-100 text-gray-600'}`}>
                        {feature.tag}
                      </span>
                    </div>
                    <h3 className={`text-base font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {feature.title}
                    </h3>
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      {feature.desc}
                    </p>
                  </Card>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
}