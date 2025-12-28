# The Farsan Hunter 🍛

A hyper-local, AI-driven Progressive Web App that gamifies the experience of exploring Gujarati street food. Built with Next.js 15, TypeScript, and modern web technologies.

## Features

- 🤖 **AI Assistant Baka**: Culturally intelligent chatbot with Gujarati dialect support
- 📸 **Food Verification**: AI-powered photo verification for earning digital stamps
- 🗺️ **Location Intelligence**: Real-time vendor discovery within 2km radius
- 🏆 **Gamification**: Leaderboards, achievements, and social features
- 📱 **PWA Ready**: Installable app with offline functionality
- 🎨 **Glassmorphism UI**: Modern Soft Bento design with smooth animations

## Tech Stack

- **Frontend**: Next.js 15 with App Router, TypeScript, Tailwind CSS v4
- **Animations**: Framer Motion for micro-interactions
- **State Management**: Zustand for lightweight state management
- **PWA**: next-pwa with service workers
- **Database**: Supabase PostgreSQL with PostGIS and pgvector
- **Authentication**: Clerk for social login and user management
- **AI Services**: AWS Bedrock with Claude 3.5 Sonnet
- **Maps**: Mapbox GL JS with custom styling
- **Storage**: AWS S3 for image storage
- **Real-time Data**: Serper Dev API for live vendor information

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Supabase account and project
- Clerk account for authentication
- AWS account for Bedrock and S3
- Mapbox account for maps
- Serper Dev API key

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd farsan-hunter
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env.local
```

4. Fill in your API keys and configuration in `.env.local`

5. Run the development server:
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser

### Environment Variables

Copy `.env.example` to `.env.local` and configure:

- **Database**: Supabase URL and keys
- **Authentication**: Clerk publishable and secret keys
- **AWS**: Access keys, region, and S3 bucket name
- **External APIs**: Serper API key and Mapbox access token

## Project Structure

```
src/
├── app/                 # Next.js App Router pages
├── components/          # Reusable UI components
│   ├── ui/             # Basic UI components
│   └── layout/         # Layout components
├── store/              # Zustand state management
├── lib/                # Utility functions and configurations
└── types/              # TypeScript type definitions
```

## PWA Features

- ✅ Web App Manifest configured
- ✅ Service Worker for offline functionality
- ✅ Installable on mobile devices
- ✅ Optimized caching strategies
- ✅ Push notification ready

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

### Design System

The app uses a custom design system based on:
- **Glassmorphism**: Backdrop blur effects and transparent elements
- **Soft Bento**: Modular card layouts with rounded corners
- **Dark Theme**: Optimized for mobile viewing
- **Micro-interactions**: Smooth animations with Framer Motion

## Deployment

The app is configured for deployment on Vercel with:
- Automatic builds from Git
- Environment variable management
- PWA optimization
- CDN distribution

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Acknowledgments

- Built for exploring Gujarat's rich street food culture
- Inspired by the need for authentic local food discovery
- Powered by modern AI and web technologies
