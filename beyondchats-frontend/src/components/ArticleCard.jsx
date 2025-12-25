export default function ArticleCard({ article }) {
  return (
    <div className="article-card">
      <h2>{article.title}</h2>

      <div className="content">
        <div>
          <h4>Original Article</h4>
          <p>{article.original_content}</p>
        </div>

        <div>
          <h4>Updated Version</h4>
          <p>{article.updated_content}</p>
        </div>
      </div>

      <small>Published on: {article.created_at}</small>
    </div>
  );
}
