# Coding Standards and Guidelines

This document outlines the coding standards, best practices, and guidelines for this project. All team members should follow these standards to ensure code quality, maintainability, and consistency.

## Table of Contents

- [Project Structure](#project-structure)
- [Naming Conventions](#naming-conventions)
- [TypeScript](#typescript)
- [React Components](#react-components)
- [Styling](#styling)
- [File Organization](#file-organization)
- [Git Workflow](#git-workflow)
- [Code Review Guidelines](#code-review-guidelines)

## Project Structure

### Directory Organization

```
app/                    # Next.js App Router pages and routes
components/             # Reusable React components
  ui/                   # shadcn/ui components (do not modify directly)
  layout/               # Layout-specific components (header, footer, sidebar)
  motion/               # Animation wrapper components (Framer Motion)
  home/                 # Homepage section components
  chat/                 # Chat-related components
  theme/                # Theme-related components
hooks/                  # Custom React hooks
lib/                    # Utility functions, helpers, and configuration
public/                 # Static assets (images, fonts, etc.)
scripts/                # Build and deployment scripts
documentation/          # Project documentation
```

### Component Organization

- **UI Components** (`components/ui/`): shadcn/ui components - do not modify directly. Use composition instead.
- **Layout Components** (`components/layout/`): Application layout components (site-header, footer, sidebar, logo)
- **Motion Components** (`components/motion/`): Reusable animation wrappers using Framer Motion
- **Home Components** (`components/home/`): Homepage section components (hero, mission, tech-stack, etc.)
- **Feature Components**: Create feature-specific component directories as needed (e.g., `components/chat/`, `components/auth/`)
- **Hooks** (`hooks/`): Shared custom hooks used across multiple components.

## Naming Conventions

### Files and Directories

- **Components**: PascalCase (e.g., `TopNavbar.tsx`, `UserProfile.tsx`)
- **Utilities/Helpers**: camelCase (e.g., `formatDate.ts`, `apiClient.ts`)
- **Directories**: kebab-case for feature directories (e.g., `user-profile/`, `api-routes/`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `MAX_RETRIES`, `API_BASE_URL`)
- **Environment Variables**: UPPER_SNAKE_CASE with prefix (e.g., `NEXT_PUBLIC_API_URL`, `DATABASE_URL`)

### Variables and Functions

- **Variables**: camelCase (e.g., `userName`, `isLoading`)
- **Functions**: camelCase (e.g., `fetchUserData`, `handleSubmit`)
- **React Components**: PascalCase (e.g., `UserCard`, `NavigationMenu`)
- **TypeScript Types/Interfaces**: PascalCase (e.g., `UserData`, `ApiResponse`)

### React Hooks

- **Custom Hooks**: Start with `use` prefix (e.g., `useAuth`, `useLocalStorage`)
- **Boolean State**: Prefix with `is`, `has`, `should` (e.g., `isLoading`, `hasError`)

## TypeScript

### Type Safety

- Use TypeScript strict mode (enabled by default)
- Avoid `any` type - use `unknown` if type is truly unknown
- Define explicit types for function parameters and return values
- Use type inference where appropriate, but be explicit for public APIs

### Type Definitions

```typescript
// Good: Explicit types
interface User {
  id: string
  name: string
  email: string
}

function getUser(id: string): Promise<User> {
  // ...
}

// Bad: Using any
function getUser(id: any): any {
  // ...
}
```

### Import Organization

1. React and Next.js imports
2. Third-party library imports
3. Internal component imports
4. Utility/helper imports
5. Type imports (use `import type` for type-only imports)

```typescript
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { formatDate } from "@/lib/utils"
import type { User } from "@/types/user"
```

## React Components

### Component Structure

1. Imports
2. Type/Interface definitions
3. Component function
4. Export

```typescript
"use client" // Only if needed for client-side features

import { useState } from "react"
import { Button } from "@/components/ui/button"

interface ComponentProps {
  title: string
  onAction: () => void
}

export function Component({ title, onAction }: ComponentProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div>
      <h1>{title}</h1>
      <Button onClick={onAction}>Action</Button>
    </div>
  )
}
```

### Component Guidelines

- **Server Components by Default**: Use Server Components unless you need client-side features (state, effects, event handlers)
- **Client Components**: Mark with `"use client"` only when necessary
- **Props Destructuring**: Destructure props in the function signature
- **Default Props**: Use default parameters instead of `defaultProps`
- **Conditional Rendering**: Use ternary or logical operators, prefer early returns for complex conditions

### Hooks

- Follow React Hooks rules (only call at top level, only in React functions)
- Create custom hooks for reusable logic
- Keep hooks focused and single-purpose

### Data Fetching & State

- **Server Components**: Prefer fetching data directly in Server Components using `await`.
- **Server Actions**: Use Server Actions (`"use server"`) for mutations and form submissions.
- **Client Fetching**: Use standard `fetch` or library (TanStack Query) only when client-side interactivity requires it (e.g. polling, infinite scroll).
- **Zod**: Use Zod for schema validation (forms, API responses, env vars).

## Styling

### Tailwind CSS

- Use Tailwind utility classes for styling
- Prefer composition over custom CSS
- Use `cn()` utility for conditional classes
- Follow mobile-first responsive design

```typescript
import { cn } from "@/lib/utils"

<div
  className={cn(
    "flex items-center gap-2",
    isActive && "bg-accent",
    className
  )}
>
```

### shadcn/ui Components

- Use shadcn/ui components from `@/components/ui/`
- Do not modify components in `components/ui/` directly
- Compose new components using existing shadcn/ui components
- Add new shadcn/ui components using: `pnpm dlx shadcn@latest add [component]`

### Dark Mode

- Use theme-aware color classes (e.g., `bg-background`, `text-foreground`)
- Test components in both light and dark modes
- Use `next-themes` for theme management

## File Organization

### Single Responsibility

- Each file should have a single, clear purpose
- Keep files focused and reasonably sized (< 300 lines when possible)
- Split large components into smaller, composable pieces

### Exports

- Use named exports for components and utilities
- Use default exports only for pages and layouts (Next.js requirement)
- Export types/interfaces alongside their usage

## Git Workflow

### Branch Naming

- `main` or `master`: Production-ready code
- `develop`: Development branch
- `feature/feature-name`: New features
- `fix/bug-description`: Bug fixes
- `refactor/description`: Code refactoring

### Commit Messages

Follow conventional commits format:

```
type(scope): subject

body (optional)

footer (optional)
```

Types:

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

Examples:

```
feat(auth): add user login functionality
fix(navbar): resolve mobile menu toggle issue
docs(readme): update installation instructions
```

### Pre-commit Hooks

- Code is automatically formatted with Prettier
- ESLint runs on staged files
- Fix any linting errors before committing

## Code Review Guidelines

### What to Review

1. **Functionality**: Does the code work as intended?
2. **Code Quality**: Is the code clean, readable, and maintainable?
3. **Type Safety**: Are types properly defined and used?
4. **Performance**: Are there any performance concerns?
5. **Security**: Are there any security vulnerabilities?
6. **Testing**: Is the code properly tested (if applicable)?
7. **Documentation**: Is the code properly documented?

### Review Checklist

- [ ] Code follows project structure and naming conventions
- [ ] TypeScript types are properly defined
- [ ] Components are properly structured
- [ ] Styling follows Tailwind CSS best practices
- [ ] No console.logs or debug code left in
- [ ] Error handling is implemented where needed
- [ ] Accessibility considerations are addressed
- [ ] Code is properly formatted and linted

## Adding New Features

### Adding a New Page

1. Create a new directory in `app/` (e.g., `app/settings/`)
2. Add `page.tsx` in the new directory
3. Update navigation in `lib/config.ts` if needed
4. Follow the page template structure

### Adding a New Component

1. Create component file in appropriate directory
2. Use TypeScript with proper types
3. Follow component structure guidelines
4. Export component for use
5. Add to appropriate directory based on scope

### Adding shadcn/ui Components

```bash
pnpm dlx shadcn@latest add [component-name]
```

This will automatically add the component to `components/ui/`.

## Testing

### Frameworks

- **Unit/Integration**: Vitest + React Testing Library (Recommended)
- **E2E**: Playwright (Recommended)

### Guidelines

- Write testable code (pure functions, smaller components)
- Test user interactions (clicks, inputs) rather than internal implementation details
- Mock external services and API calls

## Accessibility

- Use semantic HTML elements
- Include ARIA labels where appropriate
- Ensure keyboard navigation works
- Test with screen readers when possible
- Maintain proper color contrast ratios

## Performance

- Use Next.js Image component for images
- Implement code splitting where appropriate
- Optimize bundle size
- Use Server Components when possible
- Avoid unnecessary re-renders

## Questions?

If you have questions about these standards or need clarification, please reach out to your team lead or refer to the project documentation.
