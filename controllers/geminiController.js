const { GoogleGenerativeAI } = require('@google/generative-ai');

function mapGeminiError(error, defaultMessage) {
  const raw = (error && error.message ? error.message : '').toLowerCase();

  if (raw.includes('api key') || raw.includes('gemini_api_key')) {
    return { status: 503, message: 'Gemini API key is not configured' };
  }
  if (raw.includes('quota') || raw.includes('rate') || raw.includes('429')) {
    return { status: 429, message: 'AI rate limit exceeded. Wait for the limit window to expire (usually 1-3 minutes), then retry.' };
  }
  if (raw.includes('permission') || raw.includes('forbidden') || raw.includes('403')) {
    return { status: 403, message: 'AI service permission denied for this request.' };
  }
  if (raw.includes('model') || raw.includes('not found') || raw.includes('unavailable')) {
    return { status: 503, message: 'AI model is currently unavailable.' };
  }
  if (raw.includes('network') || raw.includes('fetch') || raw.includes('timeout')) {
    return { status: 502, message: 'Network error while contacting AI service.' };
  }

  return { status: 500, message: defaultMessage || 'AI request failed' };
}

// Initialize Gemini AI with error handling
let genAI;
try {
  if (process.env.GEMINI_API_KEY) {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    console.log('✅ Gemini AI initialized successfully');
  } else {
    console.warn('⚠️  GEMINI_API_KEY not found in environment variables');
  }
} catch (error) {
  console.error('❌ Failed to initialize Gemini AI:', error.message);
}

// @desc    Explain note content using Gemini AI
// @route   POST /api/ai/explain
// @access  Private
exports.explainContent = async (req, res) => {
  try {
    const { content } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Content is required' 
      });
    }

    if (!process.env.GEMINI_API_KEY || !genAI) {
      return res.status(500).json({ 
        success: false, 
        message: 'Gemini API key is not configured' 
      });
    }

    // Get the generative model
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `You are a helpful technical documentation assistant. Please explain the following content in a clear and concise way. Break down complex concepts, provide context where needed, and make it easy to understand:

${content}

Provide a well-structured explanation that includes:
1. Main topic/purpose
2. Key concepts explained
3. Important details or takeaways`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const explanation = response.text();

    res.status(200).json({
      success: true,
      explanation
    });
  } catch (error) {
    console.error('Gemini explain error:', error);
    const mapped = mapGeminiError(error, 'Error generating explanation');
    res.status(mapped.status).json({ 
      success: false, 
      message: mapped.message
    });
  }
};

// @desc    Suggest improvements for note content using Gemini AI
// @route   POST /api/ai/improve
// @access  Private
exports.suggestImprovements = async (req, res) => {
  try {
    const { content } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Content is required' 
      });
    }

    if (!process.env.GEMINI_API_KEY || !genAI) {
      return res.status(500).json({ 
        success: false, 
        message: 'Gemini API key is not configured' 
      });
    }

    // Get the generative model
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `You are an expert technical writer and documentation specialist. Please analyze the following content and suggest improvements:

${content}

Provide specific, actionable suggestions for improving this content including:
1. Clarity and readability improvements
2. Better organization or structure
3. Missing information that should be added
4. Grammar, spelling, or formatting suggestions
5. Ways to make it more professional or comprehensive

Format your response as a bulleted list of specific improvements.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const suggestions = response.text();

    res.status(200).json({
      success: true,
      suggestions
    });
  } catch (error) {
    console.error('Gemini improve error:', error);
    const mapped = mapGeminiError(error, 'Error generating suggestions');
    res.status(mapped.status).json({ 
      success: false, 
      message: mapped.message
    });
  }
};

// @desc    Generate documentation using Gemini AI
// @route   POST /api/ai/generate-docs
// @access  Private
exports.generateDocs = async (req, res) => {
  try {
    const { code, language } = req.body;

    if (!code || code.trim().length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Code is required' 
      });
    }

    if (!process.env.GEMINI_API_KEY || !genAI) {
      return res.status(500).json({ 
        success: false, 
        message: 'Gemini API key is not configured' 
      });
    }

    // Get the generative model
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `You are an expert software developer. Generate comprehensive documentation for the following ${language || 'code'}:

\`\`\`${language || ''}
${code}
\`\`\`

Create documentation in Markdown format that includes:
1. Overview/Purpose
2. Parameters/Inputs (if applicable)
3. Return values/Outputs (if applicable)
4. Usage examples
5. Important notes or considerations

Write clear, professional documentation that would help other developers understand and use this code.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const documentation = response.text();

    res.status(200).json({
      success: true,
      documentation
    });
  } catch (error) {
    console.error('Gemini generate docs error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error generating documentation',
      error: error.message 
    });
  }
};

// @desc    Explain code file using Gemini AI
// @route   POST /api/ai/explain-code
// @access  Private
exports.explainCode = async (req, res) => {
  try {
    const { code, filename } = req.body;

    if (!code || code.trim().length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Code is required' 
      });
    }

    if (!process.env.GEMINI_API_KEY || !genAI) {
      return res.status(500).json({ 
        success: false, 
        message: 'Gemini API key is not configured' 
      });
    }

    // Determine language from filename
    const ext = filename ? filename.split('.').pop().toLowerCase() : '';
    const languageMap = {
      'js': 'JavaScript',
      'jsx': 'JavaScript (React)',
      'ts': 'TypeScript',
      'tsx': 'TypeScript (React)',
      'py': 'Python',
      'java': 'Java',
      'cpp': 'C++',
      'c': 'C',
      'cs': 'C#',
      'rb': 'Ruby',
      'php': 'PHP',
      'go': 'Go',
      'rs': 'Rust',
      'swift': 'Swift',
      'kt': 'Kotlin'
    };
    const language = languageMap[ext] || 'code';

    // Get the generative model
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `You are an expert software developer and code educator. Analyze and explain the following ${language} code from the file "${filename || 'code file'}":

\`\`\`${ext}
${code}
\`\`\`

Provide a comprehensive explanation that includes:
1. **Overview**: What does this code do? What is its main purpose?
2. **Structure**: Explain the main components, functions, or classes
3. **Logic Flow**: Walk through the key logic and algorithms
4. **Key Concepts**: Explain any important programming concepts used
5. **Dependencies**: Mention any libraries, frameworks, or external dependencies
6. **Best Practices**: Highlight any good practices or potential improvements
7. **Use Cases**: When and how would this code be used?

Make your explanation clear, educational, and suitable for developers who want to understand this code.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const explanation = response.text();

    res.status(200).json({
      success: true,
      explanation
    });
  } catch (error) {
    console.error('Gemini explain code error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error explaining code',
      error: error.message 
    });
  }
};

// @desc    Generate README file using Gemini AI
// @route   POST /api/gemini/readme
// @access  Private
exports.generateReadme = async (req, res) => {
  try {
    const { projectName, description, features, techStack, codeOverview } = req.body;

    if (!projectName || projectName.trim().length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Project name is required' 
      });
    }

    if (!process.env.GEMINI_API_KEY || !genAI) {
      return res.status(500).json({ 
        success: false, 
        message: 'Gemini API key is not configured' 
      });
    }

    // Get the generative model
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    // Build context from provided information
    let context = `Project Name: ${projectName}\n\n`;
    
    if (description) {
      context += `Description: ${description}\n\n`;
    }
    
    if (features && features.length > 0) {
      context += `Features:\n${Array.isArray(features) ? features.map(f => `- ${f}`).join('\n') : features}\n\n`;
    }
    
    if (techStack && techStack.length > 0) {
      context += `Tech Stack:\n${Array.isArray(techStack) ? techStack.map(t => `- ${t}`).join('\n') : techStack}\n\n`;
    }
    
    if (codeOverview) {
      context += `Code Overview:\n${codeOverview}\n\n`;
    }

    const prompt = `You are an expert technical writer specializing in software documentation. Generate a comprehensive, professional README.md file for the following project:

${context}

Create a well-structured README that includes:

1. **Title and Description**: Clear project name and compelling description
2. **Features**: Highlight key features and capabilities
3. **Tech Stack**: List technologies, frameworks, and tools used
4. **Installation**: Step-by-step setup instructions
5. **Usage**: How to run and use the project with examples
6. **Project Structure**: Brief overview of the codebase organization (if code overview provided)
7. **API Documentation**: Key endpoints or APIs (if applicable)
8. **Configuration**: Environment variables or config files needed
9. **Contributing**: Guidelines for contributions (if applicable)
10. **License**: Suggest an appropriate license
11. **Contact/Authors**: Section for author information

Format the output in proper Markdown with:
- Clear headings (use #, ##, ###)
- Code blocks with syntax highlighting
- Badges (suggest relevant ones)
- Tables where appropriate
- Emojis for visual appeal (optional but nice)

Make it professional, comprehensive, and easy to follow. The README should be ready to use with minimal editing.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const readme = response.text();

    res.status(200).json({
      success: true,
      readme
    });
  } catch (error) {
    console.error('Gemini generate README error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error generating README',
      error: error.message 
    });
  }
};
