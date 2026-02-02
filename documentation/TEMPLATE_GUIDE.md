# Template Customization Guide

This guide will help you customize this base template for your specific project. Follow these steps to transform the template into your application.

## Table of Contents

- [Initial Setup](#initial-setup)
- [Customization Checklist](#customization-checklist)
- [Configuration Changes](#configuration-changes)
- [Navigation Customization](#navigation-customization)
- [Theme Customization](#theme-customization)
- [Adding New Pages](#adding-new-pages)
- [Removing Placeholder Content](#removing-placeholder-content)

## Initial Setup

### 1. Clone and Install

```bash
# Clone the template
git clone https://github.com/samuel-yang1/eti-starter-project.git
cd eti-starter-project

# Install dependencies
pnpm install

# Copy environment variables (the starter project will need a Gemini API key for the chat feature)
cp .env.example .env.local
```

### 2. Update Git Remote

```bash
# Remove the template remote
git remote remove origin

# Add your project remote
git remote add origin <your-repository-url>
```

### 3. Initialize Git Hooks

```bash
# Husky will be set up automatically on first install
# If needed, run manually:
pnpm prepare
```

## Customization Checklist

Use this checklist to ensure you've customized all necessary parts of the template:

- [ ] Update app name and description in `lib/config.ts`
- [ ] Update environment variables in `.env.local`
- [ ] Customize navigation items in `lib/config.ts`
- [ ] Replace placeholder pages with your content
- [ ] Update README.md with project-specific information
- [ ] Update LICENSE if needed
- [ ] Remove or update this TEMPLATE_GUIDE.md
- [ ] Update package.json name and description
- [ ] Add project-specific dependencies
- [ ] Customize theme colors if needed (see [Theme Customization](#theme-customization))

## Configuration Changes

### App Name and Branding

**File: `lib/config.ts`**

```typescript
export const appConfig = {
  name: process.env.NEXT_PUBLIC_APP_NAME || "Your App Name", // Change this
  description: "Your app description", // Update description
  url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
}
```

**File: `.env.local`**

```env
NEXT_PUBLIC_APP_NAME=My Awesome App
NEXT_PUBLIC_APP_URL=https://myapp.com
```

The app name will automatically appear in:

- Top navbar
- Page metadata (browser tab title)
- Anywhere `appConfig.name` is used

### Package Information

**File: `package.json`**

```json
{
  "name": "my-project-name",
  "version": "1.0.0",
  "description": "My project description"
}
```

## Navigation Customization

### Adding/Removing Navigation Items

**File: `lib/config.ts`**

The `navigationItems` array controls the sidebar navigation. Each item needs:

- `label`: Display text
- `href`: Route path
- `icon`: Icon name from lucide-react

```typescript
export const navigationItems = [
  {
    label: "Get Started",
    href: "/",
    icon: "Rocket",
  },
  {
    label: "Credentials",
    href: "/credentials",
    icon: "Briefcase",
  },
  {
    label: "Chat",
    href: "/chat",
    icon: "MessageSquare",
  },
] as const

export const templateItems = [
  {
    label: "Sample Dashboard",
    href: "/sample-dashboard",
    icon: "LayoutDashboard",
  },
] as const
```

**Available Icons**: Use any icon from [lucide-react](https://lucide.dev/icons/). The icon name must match exactly (case-sensitive).

**Adding Icons to Sidebar**:

1. Import the icon in `components/layout/sidebar-content.tsx`:

```typescript
import { Rocket, Briefcase, MessageSquare, LayoutDashboard } from "lucide-react"
```

2. Add to `iconMap`:

```typescript
const iconMap = {
  Rocket,
  Briefcase,
  MessageSquare,
  LayoutDashboard, // Add new icon
}
```

### Reordering Navigation

Simply reorder items in the `navigationItems` array in `lib/config.ts`.

## Theme Customization

### Using Clean Slate Theme

The template uses the Clean Slate theme from tweakcn. The theme variables are defined in `app/globals.css`.

### Customizing Colors

**File: `app/globals.css`**

Modify the CSS variables in the `:root` and `.dark` selectors:

```css
:root {
  --primary: 222.2 47.4% 11.2%;
  --primary-foreground: 210 40% 98%;
  /* Modify these values to change colors */
}
```

### Applying a Different Theme

To use a different tweakcn theme:

```bash
pnpm dlx shadcn@latest add https://tweakcn.com/r/themes/[theme-name].json
```

This will update the CSS variables in `app/globals.css`.

## Adding New Pages

### Step 1: Create Page Directory

```bash
mkdir app/my-new-page
```

### Step 2: Create Page File

**File: `app/my-new-page/page.tsx`**

```typescript
export default function MyNewPage() {
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold">My New Page</h1>
      <p>Page content here</p>
    </div>
  )
}
```

The page will automatically use the layout wrapper (navbar + sidebar).

### Step 3: Add to Navigation (Optional)

Update `lib/config.ts` to add the page to navigation:

```typescript
{
  label: "My New Page",
  href: "/my-new-page",
  icon: "FileText",
}
```

## Removing Placeholder Content

### Remove Placeholder Pages

1. Delete the page directory (e.g., `app/credentials/`)
2. Remove from navigation in `lib/config.ts`
3. Update any links that reference the page

### Clean Up Template Comments

Search for "Template:" comments in files and remove or update them:

```bash
# Find template comments
grep -r "Template:" app/ components/ lib/
```

## Adding Dependencies

### Install New Package

```bash
pnpm add package-name
```

### Add shadcn/ui Component

```bash
pnpm dlx shadcn@latest add component-name
```

### Update Type Definitions

If adding new TypeScript types, create a `types/` directory or add to existing type files.

## File Structure After Customization

Your customized project should maintain this structure:

```
app/
  ├── layout.tsx          # Root layout (keep)
  ├── page.tsx            # Home page (customize)
  ├── your-pages/         # Your custom pages
  ├── api/                # API routes
  └── globals.css         # Styles (customize if needed)

components/
  ├── ui/                 # shadcn/ui (don't modify directly)
  ├── layout/             # Layout components (site-header, footer, sidebar)
  ├── motion/             # Animation wrappers (Framer Motion)
  ├── home/               # Homepage section components
  ├── chat/               # Chat-related components
  └── your-components/    # Your custom components

lib/
  ├── utils.ts            # Utilities (add as needed)
  └── config.ts           # App config (customize)

scripts/
  └── create-app.mjs      # Deployment script

documentation/
  ├── CODING_STANDARDS.md # Development guidelines
  ├── DEPLOYMENT_GUIDE.md # Deployment instructions
  └── TEMPLATE_GUIDE.md   # This file
```

## Common Customization Patterns

### Adding Authentication

1. Install auth library (e.g., NextAuth.js)
2. Create auth components in `components/auth/`
3. Add auth pages in `app/auth/`
4. Protect routes as needed

### Adding API Routes

Create API routes in `app/api/`:

```
app/api/
  └── users/
      └── route.ts
```

### Adding Database

1. Install database client
2. Create database utilities in `lib/db/`
3. Add connection configuration
4. Create models/types as needed

## Template Maintenance

### Keeping Template Updated

If the template repository is updated:

1. Check what changed in the template
2. Review changes against your customizations
3. Merge or cherry-pick updates as needed
4. Test thoroughly after updates

**Note**: After initial customization, your project is independent. Template updates are optional.

### Version Tracking

Consider adding a version constant to track which template version you started from:

**File: `lib/config.ts`**

```typescript
export const TEMPLATE_VERSION = "1.0.0" // Update when pulling template changes
```

## Getting Help

- Refer to [CODING_STANDARDS.md](./CODING_STANDARDS.md) for development guidelines
- Check Next.js documentation: https://nextjs.org/docs
- Check shadcn/ui documentation: https://ui.shadcn.com
- Check Tailwind CSS documentation: https://tailwindcss.com/docs

## Next Steps

After customization:

1. ✅ Remove placeholder pages you don't need
2. ✅ Update all documentation files
3. ✅ Set up your deployment pipeline
4. ✅ Configure your domain and environment variables
5. ✅ Start building your features!

Good luck with your project! 🚀
