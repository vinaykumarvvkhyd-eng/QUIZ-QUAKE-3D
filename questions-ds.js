/* QUIZQUAKE — CSE-DS subject pack (add more questions to QUESTION_BANK the same way) */
TOPICS.push("DBMS & SQL","Python for Data Science","Probability & Statistics","Machine Learning");
const _t = n => TOPICS[n];
QUESTION_BANK.push(
 // DBMS & SQL
 {id:"db-e1",topic:_t(4),difficulty:"Easy",q:"Which SQL command is used to retrieve data from a table?",o:["INSERT","SELECT","UPDATE","DROP"],a:1,ex:"SELECT reads rows and columns from one or more tables."},
 {id:"db-e2",topic:_t(4),difficulty:"Easy",q:"Which key uniquely identifies each row in a table?",o:["Foreign key","Primary key","Composite index","Alternate view"],a:1,ex:"A primary key uniquely identifies every row and cannot be NULL."},
 {id:"db-m1",topic:_t(4),difficulty:"Medium",q:"Which normal form removes partial dependency on a composite key?",o:["1NF","2NF","3NF","BCNF"],a:1,ex:"2NF requires every non-key attribute to depend on the whole key, not part of it."},
 {id:"db-m2",topic:_t(4),difficulty:"Medium",q:"Which SQL clause filters groups after aggregation?",o:["WHERE","ORDER BY","HAVING","LIMIT"],a:2,ex:"HAVING filters groups produced by GROUP BY; WHERE filters rows before grouping."},
 {id:"db-h1",topic:_t(4),difficulty:"Hard",q:"Which ACID property guarantees that committed changes survive a system crash?",o:["Atomicity","Consistency","Isolation","Durability"],a:3,ex:"Durability means committed data persists, typically via write-ahead logging."},
 {id:"db-h2",topic:_t(4),difficulty:"Hard",q:"Which join returns all rows from the left table and matching rows from the right?",o:["INNER JOIN","LEFT OUTER JOIN","CROSS JOIN","SELF JOIN"],a:1,ex:"A LEFT OUTER JOIN keeps every left row, filling unmatched right columns with NULL."},
 // PYTHON FOR DATA SCIENCE
 {id:"py-e1",topic:_t(5),difficulty:"Easy",q:"Which Python library is most commonly used for tabular DataFrames?",o:["pandas","Flask","pygame","requests"],a:0,ex:"pandas provides the DataFrame, the standard structure for tabular data analysis."},
 {id:"py-e2",topic:_t(5),difficulty:"Easy",q:"Which Python built-in collection is immutable?",o:["List","Dictionary","Set","Tuple"],a:3,ex:"Tuples cannot be changed after creation; lists, dicts and sets can."},
 {id:"py-m1",topic:_t(5),difficulty:"Medium",q:"What does NumPy broadcasting allow?",o:["Sending arrays over a network","Operations on arrays of different shapes","Sorting without comparisons","Converting arrays to lists"],a:1,ex:"Broadcasting virtually stretches smaller arrays so element-wise operations work on compatible shapes."},
 {id:"py-m2",topic:_t(5),difficulty:"Medium",q:"Which pandas expression counts missing values in each column?",o:["df.count_null()","df.isna().sum()","df.missing()","df.drop().sum()"],a:1,ex:"isna() marks missing values and sum() counts the True values per column."},
 {id:"py-h1",topic:_t(5),difficulty:"Hard",q:"What does [x*x for x in range(4)] evaluate to?",o:["[1, 4, 9, 16]","[0, 1, 4, 9]","[0, 2, 4, 6]","[0, 1, 2, 3]"],a:1,ex:"range(4) yields 0..3, and each value is squared."},
 {id:"py-h2",topic:_t(5),difficulty:"Hard",q:"For a 1-D NumPy array arr, what does arr[::-1] return?",o:["A reversed view of the array","The last element only","A sorted copy","An error"],a:0,ex:"A step of -1 walks the array backwards and returns a reversed view."},
 // PROBABILITY & STATISTICS
 {id:"ps-e1",topic:_t(6),difficulty:"Easy",q:"What is the probability of getting heads on one fair coin toss?",o:["0","0.25","0.5","1"],a:2,ex:"Two equally likely outcomes give 1/2."},
 {id:"ps-e2",topic:_t(6),difficulty:"Easy",q:"What is the mean of 2, 4 and 6?",o:["3","4","5","6"],a:1,ex:"(2 + 4 + 6) / 3 = 4."},
 {id:"ps-m1",topic:_t(6),difficulty:"Medium",q:"Roughly what percentage of normal-distribution data lies within one standard deviation of the mean?",o:["50%","68%","95%","99.7%"],a:1,ex:"The empirical rule: about 68% within 1σ, 95% within 2σ, 99.7% within 3σ."},
 {id:"ps-m2",topic:_t(6),difficulty:"Medium",q:"What do the probabilities of all outcomes in a sample space add up to?",o:["0","0.5","1","It depends"],a:2,ex:"Total probability over the whole sample space is always 1."},
 {id:"ps-h1",topic:_t(6),difficulty:"Hard",q:"Bayes' theorem gives P(A|B) as:",o:["P(A)P(B)","P(B|A)P(A)/P(B)","P(A)+P(B)","P(A∩B)/P(A)"],a:1,ex:"P(A|B) = P(B|A)·P(A) / P(B)."},
 {id:"ps-h2",topic:_t(6),difficulty:"Hard",q:"What is the variance of a Bernoulli(p) random variable?",o:["p","p²","p(1−p)","1−p"],a:2,ex:"E[X²] − E[X]² = p − p² = p(1−p)."},
 // MACHINE LEARNING
 {id:"ml-e1",topic:_t(7),difficulty:"Easy",q:"Learning from labelled examples is called:",o:["Unsupervised learning","Supervised learning","Reinforcement only","Clustering"],a:1,ex:"Supervised learning trains on inputs paired with known labels."},
 {id:"ml-e2",topic:_t(7),difficulty:"Easy",q:"Which of these is a classification algorithm?",o:["Logistic regression","K-means","PCA","Apriori"],a:0,ex:"Despite the name, logistic regression predicts class probabilities."},
 {id:"ml-m1",topic:_t(7),difficulty:"Medium",q:"What is overfitting?",o:["Model is too simple to learn patterns","Model fits training noise and generalises poorly","Training data is too large","Learning rate is zero"],a:1,ex:"An overfit model memorises training data, so performance drops on unseen data."},
 {id:"ml-m2",topic:_t(7),difficulty:"Medium",q:"Which metric is the harmonic mean of precision and recall?",o:["Accuracy","ROC area","F1 score","MSE"],a:2,ex:"F1 = 2PR / (P + R)."},
 {id:"ml-h1",topic:_t(7),difficulty:"Hard",q:"Which regularisation tends to produce sparse coefficients?",o:["L1 (Lasso)","L2 (Ridge)","Dropout only","Batch norm"],a:0,ex:"The L1 penalty can drive some weights exactly to zero."},
 {id:"ml-h2",topic:_t(7),difficulty:"Hard",q:"Which activation helps reduce vanishing gradients compared with sigmoid in deep networks?",o:["ReLU","Step function","Softmax","Linear scaling"],a:0,ex:"ReLU has gradient 1 for positive inputs, so gradients shrink far less across layers."}
);
