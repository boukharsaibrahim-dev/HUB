import { motion } from 'motion/react';

export default function SplashScreen() {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-white">
      <motion.div
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1, ease: "easeOut" }}
        className="flex flex-col items-center"
      >
        <div className="w-32 h-32 bg-blue-600 rounded-2xl flex items-center justify-center shadow-xl mb-6">
          <span className="text-white text-5xl font-bold">MA</span>
        </div>
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.8 }}
          className="text-3xl font-bold text-gray-900"
        >
          Marketing Agency
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 0.8 }}
          className="text-gray-500 mt-2"
        >
          Votre partenaire communication
        </motion.p>
      </motion.div>
    </div>
  );
}
