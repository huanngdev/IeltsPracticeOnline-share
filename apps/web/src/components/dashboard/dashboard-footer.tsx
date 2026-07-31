export function DashboardFooter() {
  return (
    <footer className="text-muted-foreground flex h-10 w-full shrink-0 items-center border-t px-4 text-right text-xs lg:px-4">
      <span className="w-full truncate text-right">
        {new Date().getFullYear()} &copy; IELTS Practice
      </span>
    </footer>
  )
}
