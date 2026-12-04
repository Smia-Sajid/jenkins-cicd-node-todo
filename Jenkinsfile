pipeline {
    agent any

    environment {
        IMAGE_NAME = 'node-todo-app'
        CONTAINER_NAME = 'node-todo-app'
        APP_PORT = '8000'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                sh 'ls -la'
            }
        }

        stage('Install') {
            steps {
                sh 'npm install'
            }
        }

        stage('Test') {
            steps {
                sh 'npm test'
            }
        }

        stage('Build Image') {
            steps {
                sh 'docker build -t $IMAGE_NAME .'
            }
        }

        stage('Deploy') {
            steps {
                // Stop and remove any previous container, then run the new image.
                // `|| true` so the first run (no old container) does not fail.
                sh 'docker stop $CONTAINER_NAME || true'
                sh 'docker rm $CONTAINER_NAME || true'
                sh 'docker run -d --name $CONTAINER_NAME -p $APP_PORT:8000 $IMAGE_NAME'
                // Wait for the app, then prove it answers.
                sh 'sleep 3 && curl -f http://localhost:$APP_PORT/health'
            }
        }
    }

    post {
        success {
            echo 'Pipeline is green: tests passed, image built, app is running on port 8000.'
        }
        failure {
            echo 'Pipeline went red: check the failed stage above.'
        }
    }
}
