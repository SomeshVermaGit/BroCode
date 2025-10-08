import React, { useState } from 'react';
import './SearchPanel.css';

const SearchPanel = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  const handleSearch = () => {
    // Simulate search results
    if (searchQuery) {
      setSearchResults([
        { file: 'README.md', line: 1, content: '# Welcome to your new project!' },
        { file: 'src/index.js', line: 1, content: 'console.log("Hello, World!");' }
      ]);
    } else {
      setSearchResults([]);
    }
  };

  return (
    <div className="search-panel">
      <div className="search-input-container">
        <input
          type="text"
          className="search-input"
          placeholder="Search across all files"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
        />
        <button className="search-btn" onClick={handleSearch}>Search</button>
      </div>
      <div className="search-results">
        {searchResults.map((result, index) => (
          <div key={index} className="search-result-item">
            <div className="result-file">{result.file}:{result.line}</div>
            <div className="result-content">{result.content}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SearchPanel;