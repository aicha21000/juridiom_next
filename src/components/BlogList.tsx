"use client";
import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useTheme } from '../context/ThemeContext';
import { Article } from '@/lib/blog';
import {
    FaClock,
    FaSearch,
    FaBookOpen,
    FaPassport,
    FaBalanceScale,
    FaGlobe,
    FaFileAlt,
    FaArrowRight,
} from 'react-icons/fa';

interface BlogListProps {
    articles: Article[];
}

interface CategoryStyle {
    gradient: string;
    badgeLight: string;
    badgeDark: string;
    icon: React.ComponentType<{ className?: string }>;
}

const DEFAULT_CATEGORY_STYLE: CategoryStyle = {
    gradient: 'from-red-600 via-rose-600 to-orange-500',
    badgeLight: 'bg-red-50 text-red-700 border-red-200',
    badgeDark: 'bg-red-950/60 text-red-300 border-red-800/60',
    icon: FaBookOpen,
};

const CATEGORY_STYLES: Record<string, CategoryStyle> = {
    'État civil': {
        gradient: 'from-red-700 via-red-600 to-rose-500',
        badgeLight: 'bg-red-50 text-red-700 border-red-200',
        badgeDark: 'bg-red-950/60 text-red-300 border-red-800/60',
        icon: FaPassport,
    },
    Administratif: {
        gradient: 'from-slate-800 via-slate-700 to-red-700',
        badgeLight: 'bg-slate-100 text-slate-700 border-slate-200',
        badgeDark: 'bg-slate-800 text-slate-200 border-slate-700',
        icon: FaFileAlt,
    },
    Juridique: {
        gradient: 'from-amber-700 via-red-700 to-rose-700',
        badgeLight: 'bg-amber-50 text-amber-800 border-amber-200',
        badgeDark: 'bg-amber-950/50 text-amber-300 border-amber-800/60',
        icon: FaBalanceScale,
    },
    International: {
        gradient: 'from-emerald-700 via-teal-700 to-cyan-700',
        badgeLight: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        badgeDark: 'bg-emerald-950/50 text-emerald-300 border-emerald-800/60',
        icon: FaGlobe,
    },
    Guides: {
        gradient: 'from-rose-700 via-red-600 to-orange-600',
        badgeLight: 'bg-rose-50 text-rose-700 border-rose-200',
        badgeDark: 'bg-rose-950/60 text-rose-300 border-rose-800/60',
        icon: FaBookOpen,
    },
};

function getCategoryStyle(category?: string): CategoryStyle {
    if (!category) return DEFAULT_CATEGORY_STYLE;
    return CATEGORY_STYLES[category] || DEFAULT_CATEGORY_STYLE;
}

function formatFrenchDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}

const BlogList: React.FC<BlogListProps> = ({ articles }) => {
    const { isDarkMode } = useTheme();
    const [selectedCategory, setSelectedCategory] = useState<string>('Tous');
    const [searchQuery, setSearchQuery] = useState<string>('');

    const categories = useMemo(() => {
        const unique = new Set<string>();
        articles.forEach((article) => {
            if (article.category) unique.add(article.category);
        });
        return ['Tous', ...Array.from(unique)];
    }, [articles]);

    const filteredArticles = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return articles.filter((article) => {
            const matchesCategory =
                selectedCategory === 'Tous' || article.category === selectedCategory;
            if (!matchesCategory) return false;
            if (!query) return true;
            const haystack = [
                article.title,
                article.summary,
                article.category || '',
                ...(article.tags || []),
            ]
                .join(' ')
                .toLowerCase();
            return haystack.includes(query);
        });
    }, [articles, selectedCategory, searchQuery]);

    const showFeatured =
        selectedCategory === 'Tous' && !searchQuery.trim() && filteredArticles.length > 1;
    const featuredArticle = showFeatured ? filteredArticles[0] : null;
    const gridArticles = showFeatured ? filteredArticles.slice(1) : filteredArticles;

    return (
        <div
            className={`min-h-screen ${isDarkMode ? 'bg-gray-950 text-gray-100' : 'bg-gray-50 text-gray-900'
                } transition-colors duration-300`}
        >
            {/* Hero Section */}
            <div
                className={`py-16 ${isDarkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'
                    } border-b`}
            >
                <div className="max-w-7xl mx-auto px-6 text-center">
                    <span className="inline-block text-xs font-bold uppercase tracking-widest text-red-600 mb-3">
                        Guides & Ressources officielles
                    </span>
                    <h1 className="text-4xl md:text-5xl font-extrabold mb-4 tracking-tight">
                        Le <span className="text-red-600">Blog</span>
                    </h1>
                    <p
                        className={`text-lg md:text-xl max-w-2xl mx-auto ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                            }`}
                    >
                        Actualités, conseils pratiques et check-lists sur la traduction certifiée par un traducteur assermenté
                        arabe ↔ français, la légalisation et vos démarches administratives.
                    </p>

                    {/* Search bar */}
                    <div className="max-w-xl mx-auto mt-8 relative">
                        <FaSearch
                            className={`absolute left-4 top-1/2 -translate-y-1/2 text-sm ${isDarkMode ? 'text-gray-500' : 'text-gray-400'
                                }`}
                        />
                        <input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Rechercher un article (acte de naissance, permis, naturalisation...)"
                            aria-label="Rechercher dans le blog"
                            className={`w-full pl-11 pr-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors ${isDarkMode
                                ? 'bg-gray-950 border-gray-700 text-gray-100 placeholder-gray-500'
                                : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-500'
                                }`}
                        />
                    </div>

                    {/* Category filter pills */}
                    {categories.length > 2 && (
                        <div className="flex flex-wrap justify-center gap-2 mt-6">
                            {categories.map((cat) => {
                                const isActive = selectedCategory === cat;
                                return (
                                    <button
                                        key={cat}
                                        type="button"
                                        onClick={() => setSelectedCategory(cat)}
                                        className={`px-4 py-1.5 rounded-full text-sm font-semibold border transition-all cursor-pointer ${isActive
                                            ? 'bg-red-600 text-white border-red-600 shadow-sm'
                                            : isDarkMode
                                                ? 'bg-gray-800/70 text-gray-300 border-gray-700 hover:border-red-500'
                                                : 'bg-white text-gray-700 border-gray-200 hover:border-red-400 hover:text-red-600'
                                            }`}
                                    >
                                        {cat}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-6 py-14 space-y-12">
                {filteredArticles.length === 0 ? (
                    <div className="text-center py-20">
                        <h2 className="text-2xl font-bold mb-2 opacity-80">
                            Aucun article ne correspond à votre recherche.
                        </h2>
                        <button
                            type="button"
                            onClick={() => {
                                setSearchQuery('');
                                setSelectedCategory('Tous');
                            }}
                            className="mt-4 px-5 py-2.5 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 transition-colors cursor-pointer"
                        >
                            Réinitialiser les filtres
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Featured newest article */}
                        {featuredArticle && (() => {
                            const style = getCategoryStyle(featuredArticle.category);
                            const Icon = style.icon;
                            return (
                                <article
                                    className={`grid md:grid-cols-12 rounded-3xl overflow-hidden shadow-xl border transition-all duration-300 hover:shadow-2xl ${isDarkMode
                                        ? 'bg-gray-900 border-gray-800'
                                        : 'bg-white border-gray-100'
                                        }`}
                                >
                                    <Link
                                        href={`/blog/${featuredArticle.slug}`}
                                        className="md:col-span-5 relative min-h-[220px] flex items-center justify-center overflow-hidden"
                                    >
                                        {featuredArticle.imageUrl ? (
                                            <img
                                                src={featuredArticle.imageUrl}
                                                alt={featuredArticle.title}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div
                                                className={`w-full h-full bg-gradient-to-br ${style.gradient} p-8 flex flex-col justify-between text-white relative`}
                                            >
                                                <span className="inline-block self-start px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-xs font-bold uppercase tracking-wider">
                                                    À la une
                                                </span>
                                                <Icon className="text-7xl opacity-25 self-end" />
                                            </div>
                                        )}
                                    </Link>

                                    <div className="md:col-span-7 p-8 md:p-10 flex flex-col justify-center">
                                        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold mb-4">
                                            {featuredArticle.category && (
                                                <span
                                                    className={`px-3 py-1 rounded-full border ${isDarkMode
                                                        ? style.badgeDark
                                                        : style.badgeLight
                                                        }`}
                                                >
                                                    {featuredArticle.category}
                                                </span>
                                            )}
                                            <span
                                                className={
                                                    isDarkMode ? 'text-gray-400' : 'text-gray-500'
                                                }
                                            >
                                                {formatFrenchDate(featuredArticle.date)}
                                            </span>
                                            <span
                                                className={`inline-flex items-center gap-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                                                    }`}
                                            >
                                                <FaClock className="text-[11px]" />
                                                {featuredArticle.readingTime} min de lecture
                                            </span>
                                        </div>

                                        <h2 className="text-2xl md:text-3xl font-extrabold mb-3 leading-tight">
                                            <Link
                                                href={`/blog/${featuredArticle.slug}`}
                                                className="hover:text-red-600 transition-colors"
                                            >
                                                {featuredArticle.title}
                                            </Link>
                                        </h2>
                                        <p
                                            className={`text-base mb-6 leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-600'
                                                }`}
                                        >
                                            {featuredArticle.summary}
                                        </p>
                                        <Link
                                            href={`/blog/${featuredArticle.slug}`}
                                            className="inline-flex items-center gap-2 font-bold text-red-600 hover:text-red-700 transition-colors self-start"
                                        >
                                            Lire le guide complet <FaArrowRight className="text-sm" />
                                        </Link>
                                    </div>
                                </article>
                            );
                        })()}

                        {/* Article grid */}
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {gridArticles.map((article) => {
                                const style = getCategoryStyle(article.category);
                                const Icon = style.icon;
                                return (
                                    <article
                                        key={article.slug}
                                        className={`flex flex-col rounded-2xl overflow-hidden shadow-md border transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${isDarkMode
                                            ? 'bg-gray-900 border-gray-800'
                                            : 'bg-white border-gray-100'
                                            }`}
                                    >
                                        <Link
                                            href={`/blog/${article.slug}`}
                                            className="h-44 overflow-hidden block relative"
                                        >
                                            {article.imageUrl ? (
                                                <img
                                                    src={article.imageUrl}
                                                    alt={article.title}
                                                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                                                />
                                            ) : (
                                                <div
                                                    className={`w-full h-full bg-gradient-to-br ${style.gradient} p-5 flex flex-col justify-between text-white`}
                                                >
                                                    <span className="self-start text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-sm">
                                                        {article.category || 'Guide'}
                                                    </span>
                                                    <Icon className="text-5xl opacity-25 self-end" />
                                                </div>
                                            )}
                                        </Link>

                                        <div className="p-6 flex-1 flex flex-col">
                                            <div className="flex flex-wrap items-center gap-2 text-xs mb-3">
                                                <span className="text-red-600 font-semibold">
                                                    {formatFrenchDate(article.date)}
                                                </span>
                                                <span className="opacity-40">•</span>
                                                <span
                                                    className={`inline-flex items-center gap-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                                                        }`}
                                                >
                                                    <FaClock className="text-[10px]" />
                                                    {article.readingTime} min
                                                </span>
                                            </div>
                                            <h2 className="text-xl font-bold mb-3 leading-snug line-clamp-2">
                                                <Link
                                                    href={`/blog/${article.slug}`}
                                                    className="hover:text-red-600 transition-colors"
                                                >
                                                    {article.title}
                                                </Link>
                                            </h2>
                                            <p
                                                className={`text-sm mb-4 line-clamp-3 flex-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'
                                                    }`}
                                            >
                                                {article.summary}
                                            </p>

                                            {article.tags && article.tags.length > 0 && (
                                                <div className="flex flex-wrap gap-1.5 mb-5">
                                                    {article.tags.slice(0, 3).map((tag) => (
                                                        <span
                                                            key={tag}
                                                            className={`text-[11px] px-2.5 py-0.5 rounded-full ${isDarkMode
                                                                ? 'bg-gray-800 text-gray-300'
                                                                : 'bg-gray-100 text-gray-600'
                                                                }`}
                                                        >
                                                            #{tag}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}

                                            <Link
                                                href={`/blog/${article.slug}`}
                                                className="inline-flex items-center gap-1.5 font-semibold text-sm text-red-600 hover:text-red-700 transition-colors mt-auto"
                                            >
                                                Lire l&apos;article <FaArrowRight className="text-xs" />
                                            </Link>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    </>
                )}

                {/* Bottom CTA */}
                <section
                    className={`rounded-3xl p-8 md:p-12 border flex flex-col md:flex-row items-start md:items-center justify-between gap-6 ${isDarkMode
                        ? 'bg-gradient-to-r from-gray-900 to-red-950/40 border-gray-800'
                        : 'bg-gradient-to-r from-red-50 to-orange-50 border-red-100'
                        }`}
                >
                    <div className="max-w-xl">
                        <h2 className="text-2xl md:text-3xl font-extrabold mb-2">
                            Besoin d&apos;une traduction certifiée par un traducteur assermenté arabe ↔ français ?
                        </h2>
                        <p className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>
                            Commandez en ligne en quelques minutes ou demandez un devis personnalisé
                            pour vos documents d&apos;état civil, diplômes, permis et dossiers juridiques.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <Link
                            href="/services"
                            className="px-6 py-3 rounded-xl bg-red-600 text-white font-bold hover:bg-red-700 transition-colors shadow-sm"
                        >
                            Commander en ligne
                        </Link>
                        <Link
                            href="/devis"
                            className={`px-6 py-3 rounded-xl font-bold border transition-colors ${isDarkMode
                                ? 'border-gray-700 text-gray-100 hover:bg-gray-800'
                                : 'bg-white border-gray-300 text-gray-800 hover:border-red-500 hover:text-red-600'
                                }`}
                        >
                            Demander un devis
                        </Link>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default BlogList;
