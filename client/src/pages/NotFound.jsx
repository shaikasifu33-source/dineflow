import React from 'react';
import { Link } from 'react-router-dom';
import { UtensilsCrossed } from 'lucide-react';
import Button from '../components/Button';

const NotFound = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center hero-mesh p-4 text-center text-cream">
      <div className="p-4 bg-burgundy-700/20 rounded-full text-gold-400 mb-6 ring-8 ring-burgundy-700/10 border border-gold-400/25">
        <UtensilsCrossed size={44} />
      </div>
      <h1 className="text-4xl font-bold font-display text-cream tracking-tight mb-2">
        Table Not Found
      </h1>
      <p className="text-cream/70 text-sm max-w-sm mb-8 leading-relaxed">
        The page you requested is not on our menu or has been moved to another section.
      </p>
      <Link to="/">
        <Button className="bg-gradient-to-r from-saffron-500 to-burgundy-700 border-0">
          Return to DineFlow Home
        </Button>
      </Link>
    </div>
  );
};

export default NotFound;
