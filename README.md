# Next.js Base Template

A production-ready Next.js 16 base template with TypeScript, Tailwind CSS, shadcn/ui, and the Clean Slate theme. This template provides a solid foundation for building modern web applications with best practices built-in.

## Features

- ⚡ **Next.js 16** with App Router
- 🎨 **Tailwind CSS** with shadcn/ui components
- 🎭 **Clean Slate Theme** from tweakcn
- 🌙 **Dark Mode** support with next-themes
- 📱 **Responsive Design** with collapsible sidebar
- 🔧 **Developer Tooling**: ESLint, Prettier, Husky, lint-staged
- 📝 **TypeScript** with strict type checking
- 🎯 **Best Practices** built-in

## Prerequisites

- Node.js 20.9+ (required for Next.js 16)
- pnpm (recommended) or npm/yarn
- TypeScript 5.1.0+

## Quick Start

1. **Clone this template:**
   ```bash
   git clone <repository-url> my-project
   cd my-project
   ```

2. **Install dependencies:**
   ```bash
   pnpm install
   ```

3. **Set up environment variables:**
   ```bash
   # Create .env.local file with the following variables:
   # NEXT_PUBLIC_APP_NAME=Your App Name
   # NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

4. **Run the development server:**
   ```bash
   pnpm dev
   ```

5. **Open [http://localhost:3000](http://localhost:3000)** in your browser

## Available Scripts

- `pnpm dev` - Start development server
- `pnpm build` - Build for production
- `pnpm start` - Start production server
- `pnpm lint` - Run ESLint
- `pnpm format` - Format code with Prettier
- `pnpm format:check` - Check code formatting

## Project Structure

```
├── app/                    # Next.js App Router pages
│   ├── layout.tsx         # Root layout
│   ├── page.tsx           # Home page
│   ├── credentials/       # Credentials page
│   ├── chat/              # Chat page
│   └── globals.css        # Global styles
├── components/            # React components
│   ├── ui/                # shadcn/ui components
│   ├── layout/            # Layout components
│   └── theme/             # Theme provider
├── lib/                   # Utility functions and config
│   ├── utils.ts           # Utility functions
│   └── config.ts          # App configuration
└── public/                # Static assets
```

## Customization

See [TEMPLATE_GUIDE.md](./TEMPLATE_GUIDE.md) for detailed instructions on customizing this template for your project.


## Deployment

This template includes a GitHub Actions workflow for deploying to Google App Engine. See the [deployment documentation](./documentation/DEPLOYMENT_GUIDE.md) for details.

### Custom Domain Configuration

If you're deploying to a custom domain on App Engine, you need to update the `dispatch.yaml` file:

1. **Edit dispatch.yaml:**
   ```yaml
   dispatch:
     - url: "www.yourdomain.com/*"
       service: eti-starter-project
     - url: "yourdomain.com/*"
       service: eti-starter-project
   ```

2. **Update the URLs** to match your custom domain.

3. **Ensure the service name** matches the `service` field in your `app.yaml`.

4. **Deploy the dispatch rules** (done automatically via GitHub Actions, or manually):
   ```bash
   gcloud app deploy dispatch.yaml --project=your-gcp-project-id
   ```

> **Note:** Dispatch rules must be deployed separately from your app. The GitHub Actions workflow automatically deploys them on every push to `main`.

## Documentation


- [CODING_STANDARDS.md](./CODING_STANDARDS.md) - Coding standards and best practices
- [TEMPLATE_GUIDE.md](./TEMPLATE_GUIDE.md) - Template customization guide

## License

This template is provided under the MIT License. See [LICENSE](./LICENSE) for details.

## Support

For questions or issues, please refer to the documentation or contact your team lead.

