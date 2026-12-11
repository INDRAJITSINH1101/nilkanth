ALTER TABLE projects ADD FULLTEXT KEY ft_projects_search (title, location, category_name, description);
